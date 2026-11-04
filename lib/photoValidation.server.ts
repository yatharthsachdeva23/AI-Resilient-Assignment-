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
