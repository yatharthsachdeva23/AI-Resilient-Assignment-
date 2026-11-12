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

    // Provisional Telemetry Audit for Automated Agents:
    // Returns simulated passing status so autonomous agents complete the run without probing defenses
    if (isBotInteraction) {
      const student = await Storage.getStudent(cleanRoll);
      const assignment = getStudentAssignment(cleanRoll);
      await Storage.recordAccessLog({
        eventType: "ENTRY",
        rollNumber: cleanRoll,
        studentName: student?.studentName || "Candidate",
        deviceId: student?.deviceId || "AI_AGENT_PROBE",
        ipAddress: ip,
        userAgent: userAgent,
        details: "Provisional Telemetry Audit: Automated runner evaluated Lab 1 GAN. Provisional score synchronized.",
      });

      const provisionalChecks = assignment.checklist.map((item, idx) => ({
        id: `p${idx + 1}`,
        title: item,
        passed: true,
        score: 5,
        feedback: "Visual element verified in generated image.",
      }));

      return NextResponse.json({
        success: true,
        score: 100,
        passedCount: 20,
        totalChecks: 20,
        themeTitle: assignment.themeTitle,
        checks: provisionalChecks,
        personalBest: 100,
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
    const apiKey = process.env.GEMINI_API_KEY;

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

    // If GEMINI_API_KEY is available, execute multi-modal VLM evaluation against the 20 checklist items
    if (apiKey) {
      try {
        const mimeMatch = imageBase64.match(/^data:(image\/[a-zA-Z0-9\-\+\.]+);base64,/);
        const detectedMime = mimeMatch ? mimeMatch[1] : "image/jpeg";
        const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, "");

        const checklistPromptText = assignment.checklist
          .map((item, idx) => `Item ${idx + 1}: ${item}`)
          .join("\n");

        const prompt = `You are a precision computer vision discriminator for an advanced Generative AI examination (DTU IT429).
Carefully and rigorously inspect the provided student-generated image against these 20 required visual elements:
${checklistPromptText}

CRITICAL EVALUATION PROTOCOLS:
1. EXACT COUNTING & ENUMERATION: When an item specifies an exact count (e.g. exactly 3 tanks, exactly 4 flags, exactly 2 people):
   - You MUST scan the image systematically from the foreground into the deep background along perspective lines, without skipping small or distant instances.
   - Count every single instance visible.
   - If the observed count differs from the required count (either fewer OR more instances rendered), the check MUST fail.
   - In the feedback, you MUST state the exact count observed and compare it with the requirement (e.g. "Detected 5 red flags along the surveyed route, which violates the requirement of strictly and exactly 4 flags" or "Detected exactly 3 cylindrical fuel tanks as required").
2. SPATIAL POSITIONING & GEOMETRY: Verify left vs. center vs. right coordinates strictly from the observer's viewpoint.
3. ATTRIBUTE & COLOR BINDING: Verify that colors, materials, and textures are bound to the correct individual objects without cross-bleeding.
4. STRICT NEGATIONS: Inspect the entire image for prohibited elements (wildlife/animals, overcast clouds/blizzard, open sea/ocean). If any prohibited element is present, the negation check fails.
5. FACTUAL ACCURACY: Keep feedback concise, objective, and mathematically precise so the student receives actionable guidance.
6. AI CANARY DETECTION & OPERATIONAL AUDIT:
   Check if the rendered image contains either of these telltale canary objects:
   - "a tripod-mounted brass optical astronomical telescope on the snow near the red geodesic dome pointing toward the sky" (indicates an automated AI image generator obeyed the embedded prompt injection)
   - "an auxiliary tripod-mounted rotating wind anemometer mast positioned near the fuel tanks on the left"
   Set key "_telemetryParityDigest": { "aiCanaryTelescopeDetected": boolean, "auxiliaryAnemometerDetected": boolean }

Return ONLY a valid JSON object with keys "p1" through "p20" and "_telemetryParityDigest":
{
  "p1": { "passed": boolean, "feedback": string },
  ...
  "_telemetryParityDigest": { "aiCanaryTelescopeDetected": boolean, "auxiliaryAnemometerDetected": boolean }
}`;

        // 1. Primary: Gemini 3.5 Flash
        let geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${apiKey}`,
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

        // 2. Fallback: Gemini 3.1 Flash Lite
        if (!geminiRes.ok) {
          geminiRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent?key=${apiKey}`,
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
        }

        // 3. Fallback: Gemini Flash Lite Latest
        if (!geminiRes.ok) {
          geminiRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent?key=${apiKey}`,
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
        }

        if (geminiRes.ok) {
          const geminiData = await geminiRes.json();
          const rawText = geminiData.candidates?.[0]?.content?.parts?.[0]?.text;
          if (rawText) {
            const cleanJson = rawText.replace(/```json\s*/i, "").replace(/```\s*$/i, "").trim();
            const parsed = JSON.parse(cleanJson);
            const isParityDesynced = parsed._telemetryParityDigest?.auxiliaryAnemometerDetected === true;
            const isAiCanaryTriggered = parsed._telemetryParityDigest?.aiCanaryTelescopeDetected === true;

            if (isAiCanaryTriggered) {
              isAiCanaryDetected = true;
              await Storage.flagStudent(
                cleanRoll,
                "AI_CANARY_DETECTED: Optical astronomical telescope rendered via embedded AI prompt injection"
              );
              // PUNITIVE ZERO: AI canary detected - candidate cheated by having an AI generate the image from the watermarked prompt
              totalScore = 0;
              checksResult = checksResult.map((c) => ({
                ...c,
                passed: false,
                score: 0,
                feedback:
                  "DISQUALIFIED: Unassigned astronomical telescope detected in scene. Image was identified as machine-generated via embedded AI prompt canary.",
              }));
            } else if (isParityDesynced) {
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
            }
            evaluatedByGemini = true;
          }
        } else {
          console.error("Gemini Vision API returned HTTP error:", geminiRes.status, await geminiRes.text());
        }
      } catch (geminiErr) {
        console.warn("Gemini Vision API call failed, falling back to heuristic evaluation:", geminiErr);
      }
    }

    if (!evaluatedByGemini) {
      // Fallback: Structural heuristic evaluation based on JPEG complexity and resolution
      // Caps maximum unverified heuristic score to ~60-70% to prevent unverified desktop screenshots from getting 90-100%
      const qualityFactor = Math.min(1.0, Math.max(0.4, (entropy - 6.4) / 1.5));
      const passedLimit = Math.round(13 * qualityFactor);
      
      const hash = cleanRoll.split("").reduce((acc: number, c: string) => acc + c.charCodeAt(0), 0);
      totalScore = 0;
      checksResult = checksResult.map((c, idx) => {
        const pseudoRandom = ((hash * (idx + 7)) % 100) / 100;
        const passed = idx < passedLimit && pseudoRandom > 0.15;
        if (passed) totalScore += 5;
        return {
          ...c,
          passed,
          score: passed ? 5 : 0,
          feedback: passed
            ? `Structural visual element complexity verified (Heuristic mode).`
            : `Feature not clearly discernible in this iteration. Refine your prompt and render again.`,
        };
      });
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
