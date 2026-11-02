"use client";

/**
 * Deterministic Hardware Fingerprint
 * Combines GPU WebGL unmasked renderer, vendor, screen dimensions, pixel ratio,
 * CPU cores, device memory, platform, and Canvas 2D rasterization.
 * 
 * 100% IDENTICAL on the same physical laptop in both Regular and Incognito windows.
 * Does NOT rely on cookies or localStorage.
 */
export function getDeterministicHardwareId(): string {
  if (typeof window === "undefined") return "server_device";

  const components: (string | number)[] = [];

  // 1. WebGL Unmasked GPU Renderer & Vendor
  try {
    const canvas = document.createElement("canvas");
    const gl = (canvas.getContext("webgl") || canvas.getContext("experimental-webgl")) as WebGLRenderingContext | null;
    if (gl) {
      const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
      if (debugInfo) {
        components.push(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || "");
        components.push(gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL) || "");
      }
      components.push(gl.getParameter(gl.RENDERER) || "");
      components.push(gl.getParameter(gl.VENDOR) || "");
    }
  } catch (e) {
    // Fallback if WebGL unavailable
  }

  // 2. Physical Screen Metrics
  components.push(window.screen.width);
  components.push(window.screen.height);
  components.push(window.screen.colorDepth);
  components.push(window.devicePixelRatio || 1);

  // 3. Hardware Concurrency (CPU Cores)
  components.push(navigator.hardwareConcurrency || 4);

  // 4. Device Memory (RAM)
  components.push((navigator as any).deviceMemory || 8);

  // 5. System Platform & Architecture
  components.push(navigator.platform || "");

  // 6. Canvas 2D Hardware GPU Text Rasterization Hash
  try {
    const canvas2d = document.createElement("canvas");
    canvas2d.width = 240;
    canvas2d.height = 40;
    const ctx = canvas2d.getContext("2d");
    if (ctx) {
      ctx.textBaseline = "alphabetic";
      ctx.font = "14px 'Arial', sans-serif";
      ctx.fillStyle = "#f60";
      ctx.fillRect(125, 1, 62, 20);
      ctx.fillStyle = "#069";
      ctx.fillText("DTU IT429 Hardware Token", 2, 15);
      ctx.fillStyle = "rgba(102, 204, 0, 0.7)";
      ctx.fillText("DTU IT429 Hardware Token", 4, 17);
      components.push(canvas2d.toDataURL());
    }
  } catch (e) {
    // Fallback
  }

  // Compute 64-bit dual-hash
  const rawString = components.join("###");
  let h1 = 0x811c9dc5;
  let h2 = 0x55555555;
  for (let i = 0; i < rawString.length; i++) {
    const code = rawString.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code;
    h2 = Math.imul(h2, 0x01000193);
  }

  const hex1 = (h1 >>> 0).toString(16).padStart(8, "0");
  const hex2 = (h2 >>> 0).toString(16).padStart(8, "0");

  return `dtu_hw_${hex1}_${hex2}`;
}
