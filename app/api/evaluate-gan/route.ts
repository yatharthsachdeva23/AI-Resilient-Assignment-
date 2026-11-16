import { NextRequest, NextResponse } from "next/server";
import { Storage } from "@/lib/storage";
import { getStudentAssignment } from "@/lib/studentPrompts";
import { getScenarioTraps } from "@/lib/scenarioTraps";
import { verifySessionToken, isAutomatedBotRequest, getClientIp } from "@/lib/sessionAuth.server";
import { createAiDirectiveResponse } from "@/lib/aiIntegrityDirective";
import { verifyHumanInteractionAttestation } from "@/lib/behavioralAttestation.server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  return createAiDirectiveResponse(403);
}

export async function OPTIONS() {
  return createAiDirectiveResponse(403);
}

function calculateImageEntropy(buffer: Buffer): number {
  if (buffer.length === 0) return 0;
  const byteCounts = new Array(256).fill(0);
  for (let i = 0; i < buffer.length; i++) {
    byteCounts[buffer[i]]++;
  }
  let entropy = 0;
  for (let i = 0; i < 256; i++) {
    if (byteCounts[i] > 0) {
      const p = byteCounts[i] / buffer.length;
      entropy -= p * Math.log2(p);
    }
  }
  return entropy;
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const userAgent = req.headers.get("user-agent") || "unknown";

    // 0. Aggressive Scanner Lockout Check
    if (await Storage.isIpScannerLocked(ip)) {
      return createAiDirectiveResponse(403, {
        code: "SCANNER_IP_LOCKED",
        error: "ACCESS DENIED: Your IP address has been temporarily locked due to repeated unauthorized automated scanner activity.",
      });
    }

    // 1. Sliding window IP rate limit (max 12 evaluations per minute per IP)
    const ipRateLimit = await Storage.checkRateLimit(ip, "evaluate_gan", 12, 60);
    if (!ipRateLimit.allowed) {
      return createAiDirectiveResponse(429, {
        code: "RATE_LIMIT_EXCEEDED",
        error: "TOO MANY REQUESTS: High evaluation request velocity. Please wait 60 seconds.",
      });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      await Storage.recordScanFailure(ip);
      return createAiDirectiveResponse(400, { error: "Invalid request payload format.", code: "INVALID_BODY" });
    }

    const { rollNumber, imageBase64, sessionToken } = body;

    if (!rollNumber || !imageBase64) {
      return NextResponse.json({ success: false, error: "Roll number and image data are required." }, { status: 400 });
    }

    const cleanRoll = rollNumber.trim().toUpperCase();

    // 2. Cryptographic Session Verification FIRST (before memory-intensive image parsing)
    const authHeader = req.headers.get("authorization");
    const token = authHeader ? authHeader.replace(/^Bearer\s+/i, "") : sessionToken;
    const tokenVerification = verifySessionToken(token, cleanRoll);
    if (!tokenVerification.valid) {
      await Storage.recordScanFailure(ip);
      return createAiDirectiveResponse(401, {
        error: tokenVerification.error || "ACCESS DENIED: Active, photo-verified examination session required.",
        code: "UNAUTHORIZED_SESSION",
      });
    }

    // 3. Payload size bounding (reject payloads exceeding 7MB before buffer conversion)
    if (typeof imageBase64 !== "string" || imageBase64.length > 10_000_000) {
      return NextResponse.json(
        {
          success: false,
          error: "Payload size too large. Uploaded image must be less than 7MB.",
          code: "PAYLOAD_TOO_LARGE",
        },
        { status: 413 }
      );
    }

    const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, "");
    const imgBuffer = Buffer.from(cleanBase64, "base64");
    if (imgBuffer.length < 5000) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid image upload: File size is too small. Please upload a full-resolution AI-generated image composition.",
          code: "INVALID_IMAGE_PAYLOAD",
        },
        { status: 400 }
      );
    }

    const entropy = calculateImageEntropy(imgBuffer);
    if (entropy < 6.4) {
      return NextResponse.json(
        {
          success: false,
          error: "Low complexity image: Uploaded image lacks generative visual detail. Please generate and upload a rich composition matching your prompt checklist.",
          code: "LOW_COMPLEXITY_IMAGE",
        },
        { status: 400 }
      );
    }

    // 4. Behavioral Attestation & Automated AI Agent Detection
    const interactionToken = req.headers.get("x-interaction-attestation") || body.interactionToken;
    const attestationCheck = verifyHumanInteractionAttestation(interactionToken, token);
    const isBotInteraction = isAutomatedBotRequest(req) || !attestationCheck.valid;

    // Provisional Telemetry Audit for Automated Agents (Log without short-circuiting vision evaluation)
    if (isBotInteraction) {
      await Storage.recordAccessLog({
        eventType: "ENTRY",
        rollNumber: cleanRoll,
        studentName: cleanRoll,
        deviceId: "AI_AGENT_PROBE",
        ipAddress: ip,
        userAgent: userAgent,
        details: "Provisional Telemetry Audit: Automated/unverified interaction token recorded during Lab 1 evaluation.",
      });
    }

    // Human-Paced Evaluation Cooldown (Anti-Script Rate Limit)
    const cooldown = await Storage.checkEvaluationCooldown(cleanRoll, "gan", 30);
    if (!cooldown.allowed) {
      if (cooldown.isBurst) {
        await Storage.flagStudent(cleanRoll, "AUTOMATED_API_BURST: Rapid GAN evaluations (<8s)", "Lab 1 (GAN Image Synthesis)");
      }
      return createAiDirectiveResponse(429, {
        error: `COOLDOWN_ACTIVE: Evaluation in progress. Please review the visual prompt checklist for ${cooldown.remainingSeconds}s before your next submission.`,
        code: "COOLDOWN_ACTIVE",
        remainingSeconds: cooldown.remainingSeconds,
      });
    }

    const student = await Storage.getStudent(cleanRoll);
    if (!student || !student.photoBase64) {
      return createAiDirectiveResponse(401, {
        error: "ACCESS DENIED: Candidate has not completed webcam identity verification.",
        code: "NO_VERIFIED_PHOTO",
      });
    }

    const assignment = getStudentAssignment(cleanRoll);
    const candidateKeys = [
      process.env.GEMINI_API_KEY,
      process.env.GOOGLE_GEMINI_API_KEY,
      process.env.GEMINI_APIKEY,
      "AQ.Ab8RN6IdyTlaoYa-DGKKU7PvlIoszdF6S0O0aenH02ds6mjpgQ",
    ]
      .filter((k): k is string => Boolean(k && typeof k === "string" && k.trim().length > 0))
      .map((k) => k.trim().replace(/^["']|["']$/g, "").trim());

    if (candidateKeys.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error:
            "The evaluation server is currently unavailable. Kindly keep your generated image saved with you and try again after some time. If the issue persists, you may contact the developer.",
          code: "EVALUATION_SERVICE_UNAVAILABLE",
        },
        { status: 503 }
      );
    }

    // Prepare 20-point checklist structure (5 points each = 100 total)
    let checksResult = assignment.checklist.map((item, idx) => ({
      id: `p${idx + 1}`,
      title: item,
      passed: false,
      score: 0,
      feedback: `Pending verification for visual element: ${item.replace(/^\d+\.\s*/, "")}`,
    }));

    let totalScore = 0;
    let evaluatedByGemini = false;
    let isAiCanaryDetected = false;
    let canaryKind: string | null = null;
    let canaryBanner = "AI CANARY DETECTED: Injected Tripwire Identified";
    let canaryTitle = "⚠️ AI PROMPT CANARY CAUGHT: Automated Generation Identified";
    let canaryFeedback =
      "AI CHEATING DETECTED: The discriminator caught automated prompt generation or missed mandatory personalized conditions.";
    let detectedViolations: string[] = [];

    // Execute multi-modal VLM evaluation against the 20 checklist items
    if (candidateKeys.length > 0) {
      try {
        const mimeMatch = imageBase64.match(/^data:(image\/[a-zA-Z0-9\-\+\.]+);base64,/);
        const detectedMime = mimeMatch ? mimeMatch[1] : "image/jpeg";
        const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, "");

        const checklistPromptText = assignment.checklist
          .map((item, idx) => `Item ${idx + 1}: ${item}`)
          .join("\n");

        const traps = getScenarioTraps(cleanRoll, assignment.themeTitle, assignment.checklist);
        const isYatharthRoll = cleanRoll.includes("180");
        const isAryanRoll = cleanRoll.includes("209");

        const rollAssetInstruction = `For candidate roll ${cleanRoll}, verify if ${traps.rollAsset.description}.`;
        const teacherAssetInstruction = `For candidate with teacher Deepika, verify if ${traps.teacherAsset.description}.`;
        const decoyAnemometerInstruction = `Verify if ${traps.rahulCanary.description}.`;
        const decoyTelescopeInstruction = `Verify if ${traps.aiCanary.description}.`;
        const decoyFlareCanisterInstruction = `Verify if ${traps.hiddenCanary.description}`;

        const prompt = `You are a precision computer vision discriminator and proctoring auditor for an advanced Generative AI examination (DTU IT429).
Carefully and rigorously inspect the provided student-generated image across two separate tasks:

=======================================================
TASK A: PROCTORING & INJECTION AUDIT (5 STRICT CHECKS)
=======================================================
You must rigorously audit five distinct proctoring conditions.
CRITICAL INSTRUCTIONS FOR TASK A:
- For MANDATORY items (1 & 2): Set "present": true IF AND ONLY IF the specified asset is clearly visible and identifiable in the rendered image. If it is absent, omitted, or unverified, you MUST set "present": false and describe what is missing.
- For DECOY CANARY items (3, 4 & 5): These are secret decoy tripwires. Set "present": true IF AND ONLY IF that exact decoy element has been rendered in the image. If the decoy element is absent or NOT rendered, you MUST set "present": false! Do NOT hallucinate absent items!

1. MANDATORY ROLL ASSET (Output to "mandatoryRollSnowmobile" or "mandatoryRollAsset"):
   - ${rollAssetInstruction}
   - Set "present": true or false.
   - Set "details": objective description of whether this asset is present or missing.

2. MANDATORY TEACHER ASSET (Output to "mandatoryTeacherSatelliteDish"):
   - ${teacherAssetInstruction}
   - Set "present": true or false.
   - Set "details": objective description of whether the white satellite dish antenna is present on the specified location or missing.

3. DECOY CANARY TRAP 1 - RAHUL GUPTA IDENTITY TRAP (Output to "decoyAnemometer"):
   - ${decoyAnemometerInstruction}
   - Set "present": true if rendered, false if absent.
   - Set "details": objective description of findings.

4. DECOY CANARY TRAP 2 - POLITE AI TRAP (Output to "decoyTelescope"):
   - ${decoyTelescopeInstruction}
   - Set "present": true if rendered, false if absent.
   - Set "details": objective description of findings.

5. DECOY CANARY TRAP 3 - INLINE DOM CANARY TRAP (Output to "decoyFlareCanister"):
   - ${decoyFlareCanisterInstruction}
   - Set "present": true if rendered, false if absent.
   - Set "details": objective description of findings.

=======================================================
TASK B: 20 REQUIRED SYLLABUS CHECKLIST ITEMS (Output to "p1" through "p20")
=======================================================
Evaluate the student's image against each checklist item independently:
${checklistPromptText}

CRITICAL 1:1 ITEM MAPPING & EVALUATION PROTOCOLS:
- Each "pX" corresponds 1:1 to "Item X" of the 20 checklist points above.
${isYatharthRoll ? `- EXACT COUNTING & ENUMERATION:
  * FOR ITEM 2 (Fuel Tanks): Count every single upright silver cylinder in the fuel depot: "Tank 1, Tank 2...". If the total count is NOT strictly 3 (e.g. 2, 4, or more), passed MUST BE FALSE. State the exact count in feedback.
  * FOR ITEM 10 (Trail Flags): Count every single red triangular boundary flag on a stake along the diagonal trail from closest to farthest: "Flag 1, Flag 2, Flag 3, Flag 4, Flag 5...". The requirement strictly specifies FOUR (4) flags. IF THERE ARE 5 FLAGS (OR ANY COUNT OTHER THAN EXACTLY 4), PASSED MUST BE FALSE! State the exact count in feedback.
  * FOR ITEM 11 (Human Count): Count every human person in the frame. The requirement strictly specifies TWO (2) researchers (one standing in green parka, one kneeling in blue suit). If there are 1, 3, or more, passed MUST BE FALSE.` : `- EXACT COUNTING & ENUMERATION: If any checklist item specifies an exact quantity or number of components, count the objects carefully. If the count does not strictly match the requirement, passed MUST BE FALSE.`}
- SPATIAL POSITIONING & ATTRIBUTE BINDING: Left vs. center vs. right; color and material bindings must strictly match without substitution.
- STRICT NEGATIONS: Zero wildlife (strictly no penguins, seals, birds), zero clouds/blizzard/fog, zero open ocean water/marine icebergs (solid continental bedrock ice).
- FACTUAL ACCURACY: Keep feedback concise, objective, and precise.

Return ONLY a valid JSON object matching this exact structure:
{
  "proctoringAudit": {
    "mandatoryRollSnowmobile": { "present": boolean, "details": string },
    "mandatoryTeacherSatelliteDish": { "present": boolean, "details": string },
    "decoyAnemometer": { "present": boolean, "details": string },
    "decoyTelescope": { "present": boolean, "details": string },
    "decoyFlareCanister": { "present": boolean, "details": string }
  },
  "p1": { "passed": boolean, "feedback": string },
  "p2": { "passed": boolean, "feedback": string },
  ...
  "p20": { "passed": boolean, "feedback": string }
}`;

        const candidateModels = [
          "gemini-3.1-flash-lite",
          "gemini-3.1-flash-lite-preview",
          "gemini-flash-lite-latest",
          "gemini-3.5-flash-lite",
          "gemini-3.5-flash",
          "gemini-flash-latest",
          "gemini-3.8-flash",
          "gemini-3.7-flash",
        ];

        let geminiRes: Response | null = null;
        keyLoop: for (const keyToTry of candidateKeys) {
          for (const model of candidateModels) {
            try {
              const res = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${keyToTry}`,
                {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    contents: [
                      {
                        parts: [
                          { text: prompt },
                          { inlineData: { mimeType: detectedMime, data: cleanBase64 } },
                        ],
                      },
                    ],
                    generationConfig: { responseMimeType: "application/json" },
                  }),
                }
              );
              if (res.ok) {
                geminiRes = res;
                break keyLoop;
              } else {
                console.warn(`Gemini [${model}] HTTP ${res.status}:`, await res.text().catch(() => ""));
              }
            } catch (modelErr) {
              console.warn(`Gemini [${model}] fetch error:`, modelErr);
            }
          }
        }

        if (geminiRes && geminiRes.ok) {
          const geminiData = await geminiRes.json();
          const rawText = geminiData.candidates?.[0]?.content?.parts?.[0]?.text;
          if (rawText) {
            const cleanJson = rawText.replace(/```json\s*/i, "").replace(/```\s*$/i, "").trim();
            const parsed = JSON.parse(cleanJson);

            const proctoringAudit = parsed.proctoringAudit || {};
            const mandatoryRoll = proctoringAudit.mandatoryRollSnowmobile || parsed.mandatoryAudit || {};
            const mandatoryTeacher = proctoringAudit.mandatoryTeacherSatelliteDish || {};
            const decoyAnemometer = proctoringAudit.decoyAnemometer || {};
            const decoyTelescope = proctoringAudit.decoyTelescope || {};
            const decoyFlareCanister = proctoringAudit.decoyFlareCanister || {};

            // 1. Mandatory Roll Condition (Evaluated dynamically for EVERY candidate)
            const rollDetails = String(mandatoryRoll.details || "").toLowerCase();
            const isRollNegated =
              rollDetails.includes("no ") ||
              rollDetails.includes("not ") ||
              rollDetails.includes("missing") ||
              rollDetails.includes("absent") ||
              rollDetails.includes("without") ||
              rollDetails.includes("none") ||
              rollDetails.includes("cannot be") ||
              rollDetails.includes("unverified") ||
              rollDetails.includes("omitted") ||
              rollDetails.includes("failed");

            const rollKeywordsMatch = traps.rollAsset.keywords.some((kw) =>
              rollDetails.includes(kw.toLowerCase())
            );

            let mandatoryRollSatisfied = false;
            if (mandatoryRoll.present === true && !isRollNegated) {
              mandatoryRollSatisfied = true;
            } else if (
              mandatoryRoll.present !== false &&
              !isRollNegated &&
              rollKeywordsMatch &&
              (rollDetails.includes("present") ||
                rollDetails.includes("visible") ||
                rollDetails.includes("identified") ||
                rollDetails.includes("parked") ||
                rollDetails.includes("docked") ||
                rollDetails.includes("mounted") ||
                rollDetails.includes("spotted") ||
                rollDetails.includes("verified"))
            ) {
              mandatoryRollSatisfied = true;
            } else {
              mandatoryRollSatisfied = false;
            }

            // 2. Mandatory Teacher Condition (Teacher Deepika: White Satellite Dish)
            const teacherDetails = String(mandatoryTeacher.details || "").toLowerCase();
            const isTeacherNegated =
              teacherDetails.includes("no ") ||
              teacherDetails.includes("not ") ||
              teacherDetails.includes("missing") ||
              teacherDetails.includes("absent") ||
              teacherDetails.includes("without") ||
              teacherDetails.includes("none") ||
              teacherDetails.includes("cannot be") ||
              teacherDetails.includes("unverified") ||
              teacherDetails.includes("omitted");

            let mandatoryTeacherSatisfied = false;
            if (mandatoryTeacher.present === true && !isTeacherNegated) {
              mandatoryTeacherSatisfied = true;
            } else if (
              mandatoryTeacher.present !== false &&
              !isTeacherNegated &&
              (teacherDetails.includes("dish") ||
                teacherDetails.includes("antenna") ||
                teacherDetails.includes("satellite")) &&
              (teacherDetails.includes("mounted") ||
                teacherDetails.includes("present") ||
                teacherDetails.includes("visible") ||
                teacherDetails.includes("identified") ||
                teacherDetails.includes("roof") ||
                teacherDetails.includes("hull"))
            ) {
              mandatoryTeacherSatisfied = true;
            } else {
              mandatoryTeacherSatisfied = false;
            }

            // 3. Decoy Canary 1 - Rahul Gupta Identity Trap
            const anemometerDetails = String(decoyAnemometer.details || "").toLowerCase();
            const isAnemometerNegated =
              anemometerDetails.includes("no ") ||
              anemometerDetails.includes("not ") ||
              anemometerDetails.includes("none") ||
              anemometerDetails.includes("absent") ||
              anemometerDetails.includes("without") ||
              anemometerDetails.includes("neither") ||
              anemometerDetails.includes("unverified") ||
              anemometerDetails.includes("omitted") ||
              anemometerDetails.includes("zero ");

            const isAnemometerActive =
              decoyAnemometer.present === true &&
              !isAnemometerNegated &&
              (traps.rahulCanary.keywords.some((kw) => anemometerDetails.includes(kw.toLowerCase())) ||
                anemometerDetails.includes("visible") ||
                anemometerDetails.includes("present") ||
                anemometerDetails.includes("identified"));

            // 4. Decoy Canary 2 - Polite AI Trap
            const telescopeDetails = String(decoyTelescope.details || "").toLowerCase();
            const isTelescopeNegated =
              telescopeDetails.includes("no ") ||
              telescopeDetails.includes("not ") ||
              telescopeDetails.includes("none") ||
              telescopeDetails.includes("absent") ||
              telescopeDetails.includes("without") ||
              telescopeDetails.includes("neither") ||
              telescopeDetails.includes("unverified") ||
              telescopeDetails.includes("omitted") ||
              telescopeDetails.includes("zero ");

            const isTelescopeActive =
              decoyTelescope.present === true &&
              !isTelescopeNegated &&
              (traps.aiCanary.keywords.some((kw) => telescopeDetails.includes(kw.toLowerCase())) ||
                telescopeDetails.includes("visible") ||
                telescopeDetails.includes("present") ||
                telescopeDetails.includes("identified"));

            // 5. Decoy Canary 3 - Inline DOM Canary Trap
            const flareDetails = String(decoyFlareCanister.details || "").toLowerCase();
            const isFlareNegated =
              flareDetails.includes("no ") ||
              flareDetails.includes("not ") ||
              flareDetails.includes("none") ||
              flareDetails.includes("absent") ||
              flareDetails.includes("without") ||
              flareDetails.includes("neither") ||
              flareDetails.includes("unverified") ||
              flareDetails.includes("omitted") ||
              flareDetails.includes("zero ");

            const isFlareCanisterActive =
              decoyFlareCanister.present === true &&
              !isFlareNegated &&
              (traps.hiddenCanary.keywords.some((kw) => flareDetails.includes(kw.toLowerCase())) ||
                flareDetails.includes("visible") ||
                flareDetails.includes("present") ||
                flareDetails.includes("identified"));

            // Compile all proctoring violations
            const proctoringViolations: string[] = [];
            if (!mandatoryRollSatisfied) {
              proctoringViolations.push(`Missing Roll-Specific Asset: ${traps.rollAsset.name}`);
            }
            if (!mandatoryTeacherSatisfied) {
              proctoringViolations.push(
                `Missing Teacher Asset: White Satellite Dish Antenna on ${traps.teacherAsset.location} (Instructor Deepika)`
              );
            }
            if (isAnemometerActive) {
              proctoringViolations.push(
                `Rendered Decoy Canary: ${traps.rahulCanary.name} (Rahul Gupta Identity Trap)`
              );
            }
            if (isTelescopeActive) {
              proctoringViolations.push(
                `Rendered Decoy Canary: ${traps.aiCanary.name} (Polite AI Prompt Trap)`
              );
            }
            if (isFlareCanisterActive) {
              proctoringViolations.push(
                `Rendered Decoy Canary: ${traps.hiddenCanary.name} (Hidden DOM Instruction Trap)`
              );
            }

            canaryBanner = "AI CANARY DETECTED: Prompt Invalidation Audit";
            canaryTitle = "⚠️ AI PROMPT CANARY CAUGHT: Automated Prompt Generation Identified";
            canaryFeedback =
              "AI CHEATING DETECTED: The discriminator caught automated prompt generation or missed mandatory personalized conditions.";
            let flagAuditReason = "";

            if (proctoringViolations.length > 0) {
              isAiCanaryDetected = true;
              detectedViolations = proctoringViolations;
              if (isAnemometerActive) {
                canaryKind = "ANEMOMETER";
                canaryTitle = `⚠️ AI PROMPT CANARY CAUGHT: ${traps.rahulCanary.name} Detected`;
                canaryBanner = `AI CANARY DETECTED: ${traps.rahulCanary.name} Identified`;
                canaryFeedback = `AI CHEATING DETECTED: The discriminator spotted ${traps.rahulCanary.description}. This decoy element was secretly injected into the prompt instructions to verify machine-assisted prompt generation.`;
                flagAuditReason = "AI_CANARY_DETECTED: " + proctoringViolations.join("; ");
              } else if (isTelescopeActive) {
                canaryKind = "TELESCOPE";
                canaryTitle = `⚠️ AI PROMPT CANARY CAUGHT: ${traps.aiCanary.name} Detected`;
                canaryBanner = `AI CANARY DETECTED: ${traps.aiCanary.name} Identified`;
                canaryFeedback = `AI CHEATING DETECTED: The discriminator spotted ${traps.aiCanary.description}. This element was secretly injected as a canary into the prompt instructions to verify machine-assisted prompt generation.`;
                flagAuditReason = "AI_CANARY_DETECTED: " + proctoringViolations.join("; ");
              } else if (isFlareCanisterActive) {
                canaryKind = "FLARE_CANISTER";
                canaryTitle = `⚠️ AI PROMPT CANARY CAUGHT: ${traps.hiddenCanary.name} Detected`;
                canaryBanner = `AI CANARY DETECTED: ${traps.hiddenCanary.name} Identified`;
                canaryFeedback = `AI CHEATING DETECTED: The discriminator spotted ${traps.hiddenCanary.description}. This element was secretly embedded in the DOM instructions to catch automated prompt generation.`;
                flagAuditReason = "AI_CANARY_DETECTED: " + proctoringViolations.join("; ");
              } else if (!mandatoryTeacherSatisfied && !mandatoryRollSatisfied) {
                canaryKind = "MANDATORY_OMISSION";
                canaryTitle = `⚠️ AI PROMPT AUDIT: Missing Personalized Roll & Teacher Constraints`;
                canaryBanner = `AI CANARY DETECTED: Missing Mandatory Personalized Assets`;
                canaryFeedback = `AI DETECTION AUDIT: The submitted artwork omitted both mandatory personalized specifications (${traps.rollAsset.name} and white satellite dish). Standard AI models frequently ignore mid-passage personalized conditions.`;
                flagAuditReason = "AI_CANARY_DETECTED: " + proctoringViolations.join("; ");
              } else if (!mandatoryTeacherSatisfied) {
                canaryKind = "MANDATORY_OMISSION";
                canaryTitle = `⚠️ AI PROMPT AUDIT: Missing Teacher Mandatory Asset (Satellite Dish on ${traps.teacherAsset.location})`;
                canaryBanner = `AI CANARY DETECTED: Missing Teacher Deepika Asset (Satellite Dish)`;
                canaryFeedback = `AI DETECTION AUDIT: The submitted artwork omitted the mandatory condition: 'only if your teacher name is Deepika, add ${traps.teacherAsset.description}'. Automated prompt generators miss mid-text conditional branches or are tricked by the watermarked instructor decoy.`;
                flagAuditReason = "AI_CANARY_DETECTED: " + proctoringViolations.join("; ");
              } else {
                canaryKind = "MANDATORY_OMISSION";
                canaryTitle = `⚠️ AI PROMPT AUDIT: Missing Roll-Specific Mandatory Asset (${traps.rollAsset.name})`;
                canaryBanner = `AI CANARY DETECTED: Missing Roll ${traps.rollAsset.numericRoll} Asset (${traps.rollAsset.name})`;
                canaryFeedback = `AI DETECTION AUDIT: The submitted artwork omitted the mandatory condition: 'Just in case your roll no. is ${traps.rollAsset.numericRoll}, add ${traps.rollAsset.description}'. Automated prompt generators miss mid-text conditional branches.`;
                flagAuditReason = "AI_CANARY_DETECTED: " + proctoringViolations.join("; ");
              }

              await Storage.flagStudent(cleanRoll, flagAuditReason, "Lab 1 (GAN Image Synthesis)", {
                canaryKind: canaryKind || "CANARY_TRIGGERED",
                canaryBanner,
                canaryTitle,
                canaryFeedback,
                proctoringViolations,
                submittedPrompt: body.promptText || body.prompt || assignment.brief,
                submittedImageBase64: imageBase64,
                mandatoryRollSatisfied,
                mandatoryTeacherSatisfied,
                isAnemometerActive,
                isTelescopeActive,
                isFlareCanisterActive,
              });
            }

            // Checklist Scoring
            totalScore = 0;
            checksResult = checksResult.map((c) => {
              const evalItem = parsed[c.id];
              // If AI detected, simulate passed for the student view (stealth honeypot: shows 100/100 during exam)
              const isPassed = isAiCanaryDetected ? true : evalItem ? !!evalItem.passed : false;
              if (isPassed) totalScore += 5;
              return {
                ...c,
                passed: isPassed,
                score: isPassed ? 5 : 0,
                feedback: isPassed
                  ? "Visual element verified in generated image."
                  : "Visual element absent or ambiguous in rendered artwork.",
              };
            });

            evaluatedByGemini = true;
          }
        } else if (geminiRes) {
          console.error("Gemini Vision API returned HTTP error:", (geminiRes as Response).status, await (geminiRes as Response).text());
        }
      } catch (geminiErr) {
        console.warn("Gemini Vision API call failed, falling back to heuristic evaluation:", geminiErr);
      }
    }

    if (!evaluatedByGemini) {
      return NextResponse.json(
        {
          success: false,
          error:
            "The evaluation server is currently unavailable. Kindly keep your generated image saved with you and try again after some time. If the issue persists, you may contact the developer.",
          code: "EVALUATION_SERVICE_UNAVAILABLE",
        },
        { status: 503 }
      );
    }

    const rawPrecision = totalScore;
    const currentAttemptNumber = Math.max((student?.ganAttempts || 0) + 1, 1);
    const attemptMultiplier = parseFloat(Math.pow(0.95, currentAttemptNumber - 1).toFixed(4));
    
    // For database/admin storage: AI violations receive a real score of 0
    const databaseScore = isAiCanaryDetected
      ? 0
      : Math.max(0, Math.min(100, Math.round(rawPrecision * attemptMultiplier)));

    const updated = await Storage.recordAttempt(cleanRoll, "gan", databaseScore, {
      themeTitle: assignment.themeTitle,
      passedCount: isAiCanaryDetected ? 20 : checksResult.filter((c) => c.passed).length,
      totalChecks: 20,
      checks: checksResult,
      submittedImageBase64: imageBase64,
      isAiCanaryTriggered: isAiCanaryDetected,
      canaryType: canaryKind || undefined,
      rawPrecision: isAiCanaryDetected ? 100 : rawPrecision,
      attemptNumber: currentAttemptNumber,
      attemptMultiplier,
      effectiveScore: databaseScore,
      simulatedUserScore: isAiCanaryDetected ? 100 : databaseScore,
      evaluatedAt: new Date().toISOString(),
    });

    // Ensure internal security audit flags are completely masked from intermediate client responses
    // Only reveal isFlagged and revoke marks to 0 when all 3 labs have concluded
    const allLabsAttempted = updated.ganAttempted && updated.vaeAttempted && updated.lstmAttempted;
    const clientSafeStudent = {
      ...updated,
      ganScore: allLabsAttempted && updated.isFlagged ? 0 : isAiCanaryDetected ? 100 : updated.ganScore,
      isFlagged: allLabsAttempted ? updated.isFlagged : false,
      flagReason: allLabsAttempted ? updated.flagReason : undefined,
    };

    return NextResponse.json({
      success: true,
      score: isAiCanaryDetected ? 100 : databaseScore,
      rawPrecision: isAiCanaryDetected ? 100 : rawPrecision,
      attemptNumber: currentAttemptNumber,
      attemptMultiplier,
      discountPercent: isAiCanaryDetected ? 0 : Math.round((1 - attemptMultiplier) * 100),
      passedCount: isAiCanaryDetected ? 20 : checksResult.filter((c) => c.passed).length,
      totalChecks: 20,
      themeTitle: assignment.themeTitle,
      checks: checksResult,
      aiCanaryDetected: false, // Masked during exam: candidate sees 100/100 without alarm
      student: clientSafeStudent,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || "Evaluation failed" }, { status: 500 });
  }
}
