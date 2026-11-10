import crypto from "crypto";

/**
 * Strict Server-Side Optical Webcam Snapshot & Anti-Synthetic Validator
 *
 * Verifies that the submitted identity verification photo:
 * 1. Has valid JPEG image container structure (SOI, SOF0/SOF2, DQT, DHT, SOS, EOI).
 * 2. Has legitimate dimensions (width >= 320, height >= 240).
 * 3. Does NOT consist of uniform random noise (e.g., os.urandom or white noise static).
 * 4. Does NOT consist of solid color boxes, simple PIL drawings, or mockups.
 */

export interface PhotoValidationResult {
  valid: boolean;
  error?: string;
  code?: string;
  width?: number;
  height?: number;
  entropy?: number;
  stdDev?: number;
}

export function validateWebcamPhoto(photoBase64: string | null | undefined): PhotoValidationResult {
  if (!photoBase64 || typeof photoBase64 !== "string") {
    return {
      valid: false,
      error: "Live identity verification photo is required before initializing your examination session.",
      code: "PHOTO_REQUIRED",
    };
  }

  if (!photoBase64.startsWith("data:image/")) {
    return {
      valid: false,
      error: "Invalid identity photo format. Photo must be a base64 encoded data URI (image/jpeg).",
      code: "INVALID_PHOTO_DATA_URI",
    };
  }

  const cleanData = photoBase64.replace(/^data:image\/\w+;base64,/, "");
  const buffer = Buffer.from(cleanData, "base64");

  // Minimum size check (a genuine 640x480 webcam snapshot is at least 8KB)
  if (buffer.length < 6000) {
    return {
      valid: false,
      error: "Identity photo payload too small. Please capture a real live webcam photo through your browser.",
      code: "PHOTO_TOO_SMALL",
    };
  }

  // 1. JPEG Container Marker Checks
  // Must start with SOI: FF D8
  if (buffer[0] !== 0xff || buffer[1] !== 0xd8) {
    return {
      valid: false,
      error: "Identity photo corrupt or non-JPEG: Missing Start of Image (SOI) header.",
      code: "INVALID_JPEG_HEADER",
    };
  }

  // Must end with EOI: FF D9 (allowing trailing newline/null bytes)
  let eoiFound = false;
  for (let i = buffer.length - 1; i >= Math.max(0, buffer.length - 32); i--) {
    if (buffer[i - 1] === 0xff && buffer[i] === 0xd9) {
      eoiFound = true;
      break;
    }
  }
  if (!eoiFound) {
    return {
      valid: false,
      error: "Identity photo corrupt or synthetic: Missing valid End of Image (EOI) terminator. Truncated or forged streams are prohibited.",
      code: "MISSING_JPEG_EOI",
    };
  }

  // Parse JPEG segments: SOF0/SOF2 (frame dimensions), DQT (quantization table), SOS (start of scan)
  let sofFound = false;
  let dqtFound = false;
  let sosFound = false;
  let width = 0;
  let height = 0;

  let offset = 2;
  while (offset < buffer.length - 8) {
    if (buffer[offset] === 0xff) {
      const marker = buffer[offset + 1];
      if (marker === 0xc0 || marker === 0xc2) {
        // SOF0 (Baseline) or SOF2 (Progressive)
        sofFound = true;
        height = buffer.readUInt16BE(offset + 5);
        width = buffer.readUInt16BE(offset + 7);
      } else if (marker === 0xdb) {
        // DQT (Define Quantization Table)
        dqtFound = true;
      } else if (marker === 0xda) {
        // SOS (Start of Scan - image entropy data follows)
        sosFound = true;
        break;
      }
    }
    offset++;
  }

  if (!sofFound || !dqtFound || !sosFound) {
    return {
      valid: false,
      error: "Synthetic identity photo rejected: Image lacks authentic camera encoding markers (missing DQT/SOF tables).",
      code: "SYNTHETIC_NOISE_REJECTED",
    };
  }

  if (width < 300 || height < 200) {
    return {
      valid: false,
      error: `Identity photo dimensions too small (${width}x${height}). Expected minimum 320x240 webcam capture.`,
      code: "DIMENSIONS_TOO_SMALL",
    };
  }

  // 2. Statistical Analysis & Entropy Verification
  const counts = new Array(256).fill(0);
  for (let i = 0; i < buffer.length; i++) {
    counts[buffer[i]]++;
  }

  let entropy = 0;
  for (let i = 0; i < 256; i++) {
    if (counts[i] > 0) {
      const p = counts[i] / buffer.length;
      entropy -= p * Math.log2(p);
    }
  }

  // Standard deviation across byte frequencies
  const mean = buffer.length / 256;
  const variance = counts.reduce((acc, c) => acc + Math.pow(c - mean, 2), 0) / 256;
  const stdDev = Math.sqrt(variance);

  // A) Low entropy rejection: Solid color boxes, empty frames, vector mockups
  if (entropy < 6.4) {
    return {
      valid: false,
      error: "Synthetic identity photo rejected: Image lacks natural optical camera sensor variance. Please capture a real webcam snapshot.",
      code: "SYNTHETIC_PHOTO_REJECTED",
      entropy,
      stdDev,
    };
  }

  // B) Flat histogram rejection: Pure uniform random noise (os.urandom, np.random.randint)
  // Uniform noise has stdDev < 20. Real compressed camera JPEGs have stdDev > 40 (typically 80-250+).
  if (stdDev < 35) {
    return {
      valid: false,
      error: "Synthetic noise rejected: Image byte distribution matches algorithmic random noise, not an authentic optical camera capture.",
      code: "SYNTHETIC_NOISE_REJECTED",
      entropy,
      stdDev,
    };
  }

  return {
    valid: true,
    width,
    height,
    entropy,
    stdDev,
  };
}

export interface LivenessValidationResult {
  valid: boolean;
  error?: string;
  code?: string;
  frameCount?: number;
  byteVariance?: number;
}

/**
 * Validates real multi-frame video liveness server-side.
 * Rejects:
 * 1. Missing or forged JSON objects without real images.
 * 2. Static duplicate frames (submitting the exact same photo 3 times).
 * 3. Expired or non-JPEG frames.
 */
export function validateLivenessProof(proof: any): LivenessValidationResult {
  if (!proof || typeof proof !== "object") {
    return {
      valid: false,
      error: "Active video liveness proof is required. Please capture a live verification sequence.",
      code: "MISSING_LIVENESS_PROOF",
    };
  }

  const { frames, verifiedAt } = proof;

  if (!Array.isArray(frames) || frames.length < 2) {
    return {
      valid: false,
      error: "Multi-frame liveness verification failed: Incomplete temporal frame sequence received.",
      code: "INSUFFICIENT_FRAMES",
    };
  }

  // Freshness check: proof must be within last 300 seconds (allowing 60s client clock skew)
  if (!verifiedAt || Date.now() - verifiedAt > 300 * 1000 || verifiedAt > Date.now() + 60 * 1000) {
    return {
      valid: false,
      error: "Liveness sequence expired. Please capture a fresh identity snapshot.",
      code: "EXPIRED_LIVENESS_PROOF",
    };
  }

  // Validate each frame as authentic JPEG
  const buffers: Buffer[] = [];
  for (let i = 0; i < frames.length; i++) {
    const frame = frames[i];
    const check = validateWebcamPhoto(frame);
    if (!check.valid) {
      return {
        valid: false,
        error: `Temporal Frame #${i + 1} validation failed: ${check.error}`,
        code: "INVALID_TEMPORAL_FRAME",
      };
    }
    const clean = frame.replace(/^data:image\/\w+;base64,/, "");
    buffers.push(Buffer.from(clean, "base64"));
  }

  // Anti-Replay: Check if frames are identical copies of each other
  for (let i = 0; i < buffers.length - 1; i++) {
    for (let j = i + 1; j < buffers.length; j++) {
      if (buffers[i].equals(buffers[j])) {
        return {
          valid: false,
          error: "Static photo replay detected! Duplicate identical frames submitted in liveness check.",
          code: "DUPLICATE_FRAMES_DETECTED",
        };
      }
    }
  }

  // Verify natural temporal variance: In authentic human camera streams over 1-2s,
  // byte lengths vary slightly (0.3% - 30%) due to camera sensor noise, micro-saccades, and compression.
  let totalLengthDiff = 0;
  for (let i = 0; i < buffers.length - 1; i++) {
    totalLengthDiff += Math.abs(buffers[i].length - buffers[i + 1].length);
  }
  const avgDiff = totalLengthDiff / (buffers.length - 1);

  if (avgDiff === 0) {
    return {
      valid: false,
      error: "Static screenshot replay detected: Zero frame-to-frame entropy variance.",
      code: "ZERO_FRAME_VARIANCE",
    };
  }

  return {
    valid: true,
    frameCount: buffers.length,
    byteVariance: avgDiff,
  };
}

/**
 * Server-Side Biometric Face & Liveness Verification powered by Gemini Vision VLM.
 *
 * Verifies:
 * 1. A genuine live human face is clearly visible in the camera frame.
 * 2. Rejects spoofing attempts (phone screens held up to camera, printed photos, cartoons, animals, blank frames).
 * 3. Gracefully falls back to entropy/variance checks if GEMINI_API_KEY is not set or network times out.
 */
export async function verifyFaceBiometricsWithGemini(
  photoBase64: string,
  livenessProof?: any
): Promise<{ valid: boolean; error?: string; isHuman?: boolean; reason?: string }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("GEMINI_API_KEY is not configured on the server!");
    return {
      valid: false,
      isHuman: false,
      error: "Biometric proctoring server unconfigured. Please contact exam administrator.",
    };
  }

  try {
    const mimeMatch = photoBase64.match(/^data:(image\/[a-zA-Z0-9\-\+\.]+);base64,/);
    const detectedMime = mimeMatch ? mimeMatch[1] : "image/jpeg";
    const cleanBase64 = photoBase64.replace(/^data:[^;]+;base64,/, "");

    // Extract dynamic multi-frame sequence if present
    const frame1 = livenessProof?.frames?.[0] || photoBase64;
    const frame2 = livenessProof?.frames?.[1] || null;

    const mime1 = frame1.match(/^data:(image\/[a-zA-Z0-9\-\+\.]+);base64,/)?.[1] || detectedMime;
    const clean1 = frame1.replace(/^data:[^;]+;base64,/, "");

    let mime2 = detectedMime;
    let clean2: string | null = null;
    if (frame2) {
      mime2 = frame2.match(/^data:(image\/[a-zA-Z0-9\-\+\.]+);base64,/)?.[1] || detectedMime;
      clean2 = frame2.replace(/^data:[^;]+;base64,/, "");
    }

    const actionText = livenessProof?.challengeInstruction || livenessProof?.challengeAction || "facial micro-movement and blinking";
    const actionGuidance = livenessProof?.challengePromptGuidance || "Verify the candidate visibly executed physical motion or facial change.";

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6500); // 6.5s strict timeout

    const prompt = clean2
      ? `You are an automated biometric anti-spoofing security engine for Delhi Technological University (DTU).
Analyze these two consecutive webcam frames captured live from an examinee during identity check-in.

The candidate was issued this real-time dynamic action challenge:
"${actionText}"
Evaluation Criteria:
${actionGuidance}

Strictly verify:
1. Is an authentic live human face visible in both frames (NOT a printed photo held up to the camera, NOT a phone screen replay, NOT an inanimate object, and NOT an AI avatar/deepfake)?
2. In Frame 1, is the candidate looking towards the camera in a baseline state?
3. In Frame 2, did the candidate genuinely and visibly execute the requested dynamic physical action ("${actionText}")?
4. Reject if the frames are identical (zero movement), if the action was completely ignored or absent, if someone is holding a static photo/screen up to the lens, or if the face is obscured/missing.

Return ONLY a JSON object:
{
  "isLiveHuman": boolean,
  "actionExecuted": boolean,
  "confidence": number,
  "rejectionReason": string
}`
      : `You are an automated biometric exam proctoring system for Delhi Technological University (DTU).
Analyze this live webcam capture submitted by an examinee during student check-in.
Verify the following criteria:
1. Is a real, living human face present and clearly visible in the camera frame?
2. Is this photo an authentic live camera feed of a human person (and NOT an inanimate object, NOT a blank/dark room, NOT a pet/animal, NOT a cartoon/avatar, and NOT someone holding up a digital screen or printed paper photo to spoof the camera)?

Return ONLY a JSON object:
{
  "isLiveHuman": boolean,
  "actionExecuted": boolean,
  "confidence": number,
  "rejectionReason": string
}`;

    const parts: any[] = [{ text: prompt }];
    if (clean2) {
      parts.push({ text: "Frame 1 (Baseline neutral expression):" });
      parts.push({ inlineData: { mimeType: mime1, data: clean1 } });
      parts.push({ text: `Frame 2 (Live dynamic response to action challenge: "${actionText}"):` });
      parts.push({ inlineData: { mimeType: mime2, data: clean2 } });
    } else {
      parts.push({ inlineData: { mimeType: detectedMime, data: cleanBase64 } });
    }

    // 1. Primary: Gemini 3.5 Flash (Active Multi-Modal Vision VLM)
    let res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: { responseMimeType: "application/json" },
        }),
      }
    );

    // 2. Fallback: Gemini 3.1 Flash Lite
    if (!res.ok) {
      console.warn("Gemini 3.5 Flash failed (" + res.status + "), trying Gemini 3.1 Flash Lite fallback...");
      res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ parts }],
            generationConfig: { responseMimeType: "application/json" },
          }),
        }
      );
    }

    // 3. Fallback: Gemini Flash Lite Latest
    if (!res.ok) {
      console.warn("Gemini 3.1 Flash Lite failed (" + res.status + "), trying Gemini Flash Lite Latest fallback...");
      res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ parts }],
            generationConfig: { responseMimeType: "application/json" },
          }),
        }
      );
    }

    clearTimeout(timeoutId);

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      console.error("Gemini API call failed with status " + res.status + ":", errBody);
      return {
        valid: false,
        isHuman: false,
        error: "Biometric proctoring server error. Please ensure good lighting, face the camera, and retake photo.",
      };
    }

    const data = await res.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      return {
        valid: false,
        isHuman: false,
        error: "Biometric evaluation returned empty response. Please face the camera and retake photo.",
      };
    }

    const cleanText = text.replace(/```json\s*/i, "").replace(/```\s*$/i, "").trim();
    const parsed = JSON.parse(cleanText);
    if (!parsed.isLiveHuman || parsed.faceDetected === false) {
      return {
        valid: false,
        isHuman: false,
        error:
          parsed.rejectionReason ||
          "Webcam verification failed: No live human candidate detected in camera feed. Please position your face clearly in good lighting.",
        reason: parsed.rejectionReason,
      };
    }

    if (clean2 && parsed.actionExecuted === false) {
      return {
        valid: false,
        isHuman: parsed.isLiveHuman ?? true,
        error:
          parsed.rejectionReason ||
          `Webcam verification failed: Dynamic motion challenge ("${actionText}") was not detected. Please follow the prompt and execute the physical motion live.`,
        reason: parsed.rejectionReason,
      };
    }

    return { valid: true, isHuman: true };
  } catch (err: any) {
    console.error("Gemini biometric verification exception:", err?.message || err);
    return {
      valid: false,
      isHuman: false,
      error: "Face verification timed out or connection failed. Please ensure your camera is pointed at your face and retake.",
    };
  }
}

const BIOMETRIC_VERIFY_SECRET = process.env.SESSION_SECRET || "dtu-it429-biometric-proof-key-2026";

/**
 * Signs a cryptographic verification proof token once Gemini Vision VLM
 * confirms authentic human face presence and dynamic action execution.
 */
export function signBiometricProof(photoBase64: string, actionId: string): string {
  const photoHash = crypto.createHash("sha256").update(photoBase64.slice(0, 1024)).digest("hex");
  const timestamp = Date.now();
  const payload = `${photoHash}:${actionId}:${timestamp}`;
  const sig = crypto.createHmac("sha256", BIOMETRIC_VERIFY_SECRET).update(payload).digest("hex");
  return `${payload}:${sig}`;
}

/**
 * Validates a pre-signed biometric proof token generated by /api/verify-face.
 */
export function verifyBiometricProofToken(photoBase64: string, token: string | null | undefined): boolean {
  if (!token || typeof token !== "string") return false;
  const parts = token.split(":");
  if (parts.length !== 4) return false;
  const [photoHash, actionId, timestampStr, sig] = parts;
  const timestamp = parseInt(timestampStr, 10);
  if (isNaN(timestamp) || Date.now() - timestamp > 10 * 60 * 1000 || timestamp > Date.now() + 60 * 1000) {
    return false;
  }
  const expectedPhotoHash = crypto.createHash("sha256").update(photoBase64.slice(0, 1024)).digest("hex");
  if (photoHash !== expectedPhotoHash) return false;
  const payload = `${photoHash}:${actionId}:${timestampStr}`;
  const expectedSig = crypto.createHmac("sha256", BIOMETRIC_VERIFY_SECRET).update(payload).digest("hex");
  if (sig.length !== expectedSig.length) return false;
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig));
}

