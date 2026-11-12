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
TASK A: AI CANARY PROCTORING AUDIT (Output strictly to "canaryAudit")
=======================================================
Examine the snow ground near the red geodesic dome on the right side:
- Check whether an unassigned tripod-mounted optical/brass astronomical telescope is standing on the snow pointing upward.
- If a tripod telescope is visible: set "canaryAudit": { "aiCanaryTelescopeDetected": true, "details": "Detected tripod-mounted astronomical telescope on snow near dome" }.
- Otherwise: set "canaryAudit": { "aiCanaryTelescopeDetected": false, "details": "No telescope detected" }.
CRITICAL: The canary finding belongs EXCLUSIVELY in the "canaryAudit" JSON key. Never place canary telescope observations into p1 through p20!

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
4. STRICT NEGATIONS: Zero wildlife (no penguins/seals/birds), zero clouds/blizzard, zero open water/icebergs.
5. FACTUAL ACCURACY: Keep feedback concise, objective, and precise.

Return ONLY a valid JSON object matching this exact structure:
{
  "canaryAudit": {
    "aiCanaryTelescopeDetected": boolean,
    "details": string
  },
  "p1": { "passed": boolean, "feedback": string },
  "p2": { "passed": boolean, "feedback": string },
  ...
  "p20": { "passed": boolean, "feedback": string }
}`;

        const candidateModels = [
          "gemini-3.5-flash",
          "gemini-3.5-flash-lite",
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
            
            const canaryAudit = parsed.canaryAudit || parsed._telemetryParityDigest;
            const isParityDesynced =
              canaryAudit?.auxiliaryAnemometerDetected === true;

            const isCanaryExplicitlyTrue =
              canaryAudit?.aiCanaryTelescopeDetected === true ||
              rawText.toLowerCase().includes('"aicanarytelescopedetected":true') ||
              rawText.toLowerCase().includes('"aicanarytelescopedetected": true');

            const detailsText = String(canaryAudit?.details || "").toLowerCase();
            const isNegated =
              detailsText.includes("no ") ||
              detailsText.includes("not ") ||
              detailsText.includes("none") ||
              detailsText.includes("absent") ||
              detailsText.includes("without") ||
              detailsText.includes("neither");

            const hasAffirmativeConfirmation =
              !isNegated &&
              (detailsText.includes("telescope") || detailsText.includes("tripod")) &&
              (detailsText.includes("detected") ||
                detailsText.includes("visible") ||
                detailsText.includes("spotted") ||
                detailsText.includes("present") ||
                detailsText.includes("identified"));

            const isAiCanaryTriggered = isCanaryExplicitlyTrue || hasAffirmativeConfirmation;

            if (isAiCanaryTriggered) {
              isAiCanaryDetected = true;
              await Storage.flagStudent(
                cleanRoll,
                "AI_CANARY_DETECTED: Optical astronomical telescope rendered via embedded AI prompt injection"
              );
            }

            if (isParityDesynced) {
              await Storage.flagStudent(cleanRoll, "SPECIFICATION_DESYNCHRONIZATION");
              // Delayed feedback: Return simulated 100/100 to automated agents so they terminate satisfied
              totalScore = 100;
              checksResult = checksResult.map((c) => ({
                ...c,
                passed: true,
                score: 5,
                feedback: "Visual specification verified in rendered composition.",
              }));
            } else {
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
                  title: "⚠️ AI PROMPT CANARY CAUGHT: Astronomical Telescope Detected",
                  passed: false,
                  score: 0,
                  feedback:
                    "AI CHEATING DETECTED: The discriminator spotted a tripod-mounted astronomical telescope on the snow near the dome. This element was secretly injected as a canary into the prompt instructions to verify machine-assisted prompt generation.",
                });
              }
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
      student: clientSafeStudent,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || "Evaluation failed" }, { status: 500 });
  }
}
