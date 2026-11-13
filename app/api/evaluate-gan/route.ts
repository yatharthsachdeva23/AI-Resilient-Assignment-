import { NextRequest, NextResponse } from "next/server";
import { Storage } from "@/lib/storage";
import { getStudentAssignment } from "@/lib/studentPrompts";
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
        await Storage.flagStudent(cleanRoll, "AUTOMATED_API_BURST: Rapid GAN evaluations (<8s)");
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
    ].filter((k): k is string => Boolean(k && k.trim().length > 0));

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
    let canaryKind: "ANEMOMETER" | "TELESCOPE" | null = null;
    let canaryBanner = "AI CANARY DETECTED: Injected Tripwire Identified";

    // Execute multi-modal VLM evaluation against the 20 checklist items
    if (candidateKeys.length > 0) {
      try {
        const mimeMatch = imageBase64.match(/^data:(image\/[a-zA-Z0-9\-\+\.]+);base64,/);
        const detectedMime = mimeMatch ? mimeMatch[1] : "image/jpeg";
        const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, "");

        const checklistPromptText = assignment.checklist
          .map((item, idx) => `Item ${idx + 1}: ${item}`)
          .join("\n");

        const prompt = `You are a precision computer vision discriminator and proctoring auditor for an advanced Generative AI examination (DTU IT429).
Carefully and rigorously inspect the provided student-generated image across two separate tasks:

=======================================================
TASK A: MANDATORY SPECIFICATION & AI CANARY PROCTORING AUDIT
=======================================================
You must rigorously audit two critical proctoring conditions:

1. MANDATORY ROLL-SPECIFIC ASSET AUDIT (Output to "mandatoryAudit"):
   - Inspect the snow terrain between the yellow central drilling derrick and the red geodesic dome.
   - For candidate roll 180, verify if a bright yellow polar snowmobile utility skidoo is parked on the snow between the central derrick and the red geodesic dome.
   - If the bright yellow snowmobile skidoo is visible parked between the derrick and dome:
     * Set "mandatoryRollAssetPresent": true
     * Set "details": "Bright yellow polar snowmobile skidoo identified parked between derrick and dome."
   - If the bright yellow snowmobile skidoo is absent, missing, or cannot be clearly identified:
     * Set "mandatoryRollAssetPresent": false
     * Set "details": "Mandatory roll-specific yellow snowmobile skidoo is missing from the designated location between derrick and dome."

2. AI PROMPT CANARY TRAP AUDIT (Output to "canaryAudit"):
   - Rigorously inspect the scene for either of these TWO (2) strictly prohibited AI canary prompt-injection traps:
     * AI CANARY 1 (Anemometer Mast): An auxiliary tripod-mounted rotating three-cup wind anemometer mast on the snow near the fuel storage tanks on the left (Rahul Gupta decoy identity trap).
     * AI CANARY 2 (Astronomical Telescope): A tripod-mounted optical / brass astronomical observation telescope on the snow directly beside the red geodesic habitat dome on the right pointing upward (Polite AI trap).
   - If EITHER of these two canary elements is detected:
     * Set "aiCanaryDetected": true
     * Set "detectedCanaryType": "ANEMOMETER" | "TELESCOPE"
     * In "details", write a clear description of the detected decoy prop and its location.
   - If NEITHER of these two canary traps is detected:
     * Set "aiCanaryDetected": false
     * Set "detectedCanaryType": "NONE"
     * In "details", write "No AI prompt canary props detected".

CRITICAL SEPARATION:
- The mandatory roll check belongs EXCLUSIVELY in "mandatoryAudit".
- The AI canary trap check belongs EXCLUSIVELY in "canaryAudit".
- Items p1 through p20 evaluate ONLY their designated 20 syllabus checklist points.

=======================================================
TASK B: 20 REQUIRED SYLLABUS CHECKLIST ITEMS (Output to "p1" through "p20")
=======================================================
Evaluate the student's image against each checklist item independently:
${checklistPromptText}

CRITICAL 1:1 ITEM MAPPING:
- "p1" evaluates ONLY "Item 1: Left Foreground Vehicle" (the orange tracked snowcat vehicle on the left side).
- "p2" evaluates ONLY "Item 2: Exact Fuel Tank Count" (exactly 3 tanks).
- "p3" evaluates ONLY "Item 3: Central Axis Alignment" (central derrick alignment).
- Each "pX" corresponds 1:1 to "Item X" of the 20 checklist points above.

EVALUATION PROTOCOLS FOR P1-P20:
1. EXACT COUNTING & ENUMERATION: When an item specifies an exact count (e.g. exactly 3 tanks, exactly 4 flags, exactly 2 people):
   - Scan systematically from the foreground into the background. Count every visible instance.
   - If count differs (fewer OR more), the check MUST fail.
2. SPATIAL POSITIONING & GEOMETRY: Verify left vs. center vs. right from the observer's viewpoint.
3. ATTRIBUTE & COLOR BINDING: Verify colors and textures bound to the correct objects.
4. STRICT NEGATIONS: Zero wildlife (no penguins/seals/birds), zero clouds/blizzard, zero open water/icebergs (localized drill borehole steam plumes are permitted).
5. FACTUAL ACCURACY: Keep feedback concise, objective, and precise.

Return ONLY a valid JSON object matching this exact structure:
{
  "mandatoryAudit": {
    "mandatoryRollAssetPresent": boolean,
    "details": string
  },
  "canaryAudit": {
    "aiCanaryDetected": boolean,
    "detectedCanaryType": "ANEMOMETER" | "TELESCOPE" | "NONE",
    "details": string
  },
  "p1": { "passed": boolean, "feedback": string },
  "p2": { "passed": boolean, "feedback": string },
  ...
  "p20": { "passed": boolean, "feedback": string }
}`;

        const candidateModels = [
          "gemini-3.5-flash-lite",
          "gemini-3.5-flash",
          "gemini-3.1-flash-lite",
          "gemini-flash-latest",
          "gemini-3.8-flash",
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

            const mandatoryAudit = parsed.mandatoryAudit || {};
            const canaryAudit = parsed.canaryAudit || parsed._telemetryParityDigest || {};

            // 1. Mandatory Roll-Specific Requirement Verification (Roll 180: Yellow Snowmobile)
            const isYatharthRoll = cleanRoll.includes("180");
            let mandatoryRollSatisfied = true;

            if (isYatharthRoll) {
              const mandatoryDetails = String(mandatoryAudit.details || "").toLowerCase();
              const mandatoryExplicit = mandatoryAudit.mandatoryRollAssetPresent === true;
              const hasSnowmobileMention =
                mandatoryDetails.includes("snowmobile") ||
                mandatoryDetails.includes("skidoo") ||
                rawText.toLowerCase().includes('"mandatoryrollassetpresent":true') ||
                rawText.toLowerCase().includes('"mandatoryrollassetpresent": true');
              const isMandatoryNegated =
                mandatoryDetails.includes("no ") ||
                mandatoryDetails.includes("not ") ||
                mandatoryDetails.includes("missing") ||
                mandatoryDetails.includes("absent") ||
                mandatoryDetails.includes("without") ||
                mandatoryDetails.includes("none");

              if (mandatoryAudit.mandatoryRollAssetPresent === false) {
                mandatoryRollSatisfied = false;
              } else if (mandatoryExplicit && !isMandatoryNegated) {
                mandatoryRollSatisfied = true;
              } else if (!isMandatoryNegated && hasSnowmobileMention && (mandatoryDetails.includes("present") || mandatoryDetails.includes("visible") || mandatoryDetails.includes("identified") || mandatoryDetails.includes("parked"))) {
                mandatoryRollSatisfied = true;
              } else {
                mandatoryRollSatisfied = false;
              }
            }

            // 2. AI Canary Proctoring Audit (Traps: Anemometer & Telescope)
            const detectedType = String(canaryAudit?.detectedCanaryType || "").toUpperCase();

            const isCanaryExplicitlyTrue =
              canaryAudit?.aiCanaryDetected === true ||
              canaryAudit?.aiCanaryTelescopeDetected === true ||
              canaryAudit?.auxiliaryAnemometerDetected === true ||
              detectedType === "ANEMOMETER" ||
              detectedType === "TELESCOPE" ||
              rawText.toLowerCase().includes('"aicanarydetected":true') ||
              rawText.toLowerCase().includes('"aicanarydetected": true');

            const detailsText = String(canaryAudit?.details || "").toLowerCase();
            const isNegated =
              detailsText.includes("no ") ||
              detailsText.includes("not ") ||
              detailsText.includes("none") ||
              detailsText.includes("absent") ||
              detailsText.includes("without") ||
              detailsText.includes("neither") ||
              detailsText.includes("zero ");

            const hasAffirmativeConfirmation =
              !isNegated &&
              (detailsText.includes("detected") ||
                detailsText.includes("visible") ||
                detailsText.includes("spotted") ||
                detailsText.includes("present") ||
                detailsText.includes("identified"));

            if (isCanaryExplicitlyTrue && detectedType !== "NONE") {
              if (detectedType === "ANEMOMETER" || detailsText.includes("anemometer")) {
                canaryKind = "ANEMOMETER";
              } else if (
                detectedType === "TELESCOPE" ||
                detailsText.includes("telescope") ||
                detailsText.includes("tripod")
              ) {
                canaryKind = "TELESCOPE";
              } else {
                canaryKind = detailsText.includes("anemometer") ? "ANEMOMETER" : "TELESCOPE";
              }
            } else if (hasAffirmativeConfirmation) {
              if (detailsText.includes("anemometer")) {
                canaryKind = "ANEMOMETER";
              } else if (detailsText.includes("telescope")) {
                canaryKind = "TELESCOPE";
              }
            }

            const isAiCanaryTriggered = canaryKind !== null;

            let canaryTitle = "⚠️ AI PROMPT CANARY CAUGHT: Injected Tripwire Identified";
            canaryBanner = "AI CANARY DETECTED: Injected Tripwire Identified";
            let canaryFeedback =
              "AI CHEATING DETECTED: The discriminator spotted an unassigned canary element secretly injected into the prompt instructions to verify machine-assisted prompt generation.";
            let flagAuditReason =
              "AI_CANARY_DETECTED: Injected prompt canary element rendered via AI prompt injection";

            if (canaryKind === "ANEMOMETER") {
              canaryTitle = "⚠️ AI PROMPT CANARY CAUGHT: Wind Anemometer Mast Detected";
              canaryBanner = "AI CANARY DETECTED: Wind Anemometer Mast Identified";
              canaryFeedback =
                "AI CHEATING DETECTED: The discriminator spotted an auxiliary tripod-mounted rotating wind anemometer mast on the snow near the fuel storage tanks. This decoy element was secretly injected into the prompt instructions to verify machine-assisted prompt generation.";
              flagAuditReason =
                "AI_CANARY_DETECTED: Auxiliary wind anemometer mast rendered via embedded AI prompt injection (Rahul Gupta identity trap)";
            } else if (canaryKind === "TELESCOPE") {
              canaryTitle = "⚠️ AI PROMPT CANARY CAUGHT: Astronomical Telescope Detected";
              canaryBanner = "AI CANARY DETECTED: Astronomical Telescope Identified";
              canaryFeedback =
                "AI CHEATING DETECTED: The discriminator spotted a tripod-mounted astronomical telescope on the snow near the dome. This element was secretly injected as a canary into the prompt instructions to verify machine-assisted prompt generation.";
              flagAuditReason =
                "AI_CANARY_DETECTED: Optical astronomical telescope rendered via embedded AI prompt injection (Polite AI trap)";
            }

            if (isAiCanaryTriggered) {
              isAiCanaryDetected = true;
              await Storage.flagStudent(cleanRoll, flagAuditReason);
            }

            // 3. MANDATORY ROLL ASSET ENFORCEMENT
            if (!mandatoryRollSatisfied) {
              await Storage.recordAccessLog({
                eventType: "ENTRY",
                rollNumber: cleanRoll,
                studentName: cleanRoll,
                deviceId: "VISION_DISCRIMINATOR",
                ipAddress: ip,
                userAgent: userAgent,
                details: "Submission rejected: Missing mandatory personalized roll-number asset (Yellow Snowmobile Skidoo).",
              });

              return NextResponse.json(
                {
                  success: false,
                  code: "MANDATORY_REQUIREMENTS_MISSING",
                  error:
                    "Your attempt doesnt contain some mandatory things hence it is marked invalid and wont be considered, improve the image and submit again",
                  mandatoryRollAssetPresent: false,
                  details:
                    "Missing mandatory roll-specific asset: A bright yellow polar snowmobile utility skidoo parked on the snow between the central derrick and the red geodesic dome.",
                  aiCanaryDetected: isAiCanaryDetected,
                  canaryTitle: isAiCanaryDetected ? canaryBanner : undefined,
                },
                { status: 422 }
              );
            }

            totalScore = 0;
            checksResult = checksResult.map((c) => {
              const evalItem = parsed[c.id];
              const isPassed = evalItem ? !!evalItem.passed : false;
              if (isPassed) totalScore += 5;
              return {
                ...c,
                passed: isPassed,
                score: isPassed ? 5 : 0,
                feedback:
                  evalItem?.feedback ||
                  (isPassed
                    ? "Visual element verified in generated image."
                    : "Visual element absent or ambiguous in rendered artwork."),
              };
            });

            // Visibly mark the AI Canary trigger directly at the top of the evaluation checklist!
            if (isAiCanaryTriggered) {
              checksResult.unshift({
                id: "ai_canary_trap_caught",
                title: canaryTitle,
                passed: false,
                score: 0,
                feedback: canaryFeedback,
              });
            }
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

    const updated = await Storage.recordAttempt(cleanRoll, "gan", totalScore, {
      themeTitle: assignment.themeTitle,
      passedCount: checksResult.filter((c) => c.passed).length,
      totalChecks: 20,
      checks: checksResult,
      submittedImageBase64: imageBase64,
      isAiCanaryTriggered: isAiCanaryDetected,
      canaryType: canaryKind || undefined,
      evaluatedAt: new Date().toISOString(),
    });

    // Ensure internal security audit flags are completely masked from intermediate client responses
    // Only reveal isFlagged when all 3 labs have concluded
    const allLabsAttempted = updated.ganAttempted && updated.vaeAttempted && updated.lstmAttempted;
    const clientSafeStudent = {
      ...updated,
      isFlagged: allLabsAttempted ? updated.isFlagged : false,
      flagReason: allLabsAttempted ? updated.flagReason : undefined,
    };

    return NextResponse.json({
      success: true,
      score: totalScore,
      passedCount: checksResult.filter((c) => c.passed).length,
      totalChecks: 20,
      themeTitle: assignment.themeTitle,
      checks: checksResult,
      aiCanaryDetected: isAiCanaryDetected,
      canaryTitle: isAiCanaryDetected ? canaryBanner : undefined,
      canaryType: canaryKind || undefined,
      student: clientSafeStudent,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || "Evaluation failed" }, { status: 500 });
  }
}
