"use client";

/**
 * Deterministic Hardware Fingerprint
 * Combines persistent client storage with GPU WebGL unmasked renderer, vendor,
 * screen dimensions, pixel ratio, CPU cores, device memory, platform, and Canvas 2D rasterization.
 * 
 * Guarantees 100% IDENTICAL device ID on the same physical browser across reloads,
 * zoom adjustments, tab re-openings, and browser restarts.
 */
export function getDeterministicHardwareId(): string {
  if (typeof window === "undefined") return "server_device";

  // 1. Check persistent localStorage cache first (guarantees 100% stability across reloads)
  try {
    const cached = localStorage.getItem("dtu_device_id");
    if (cached && cached.startsWith("dtu_hw_") && cached.length >= 15) {
      return cached;
    }
  } catch (e) {}

  // 2. Check persistent cookie (backup across sessions)
  try {
    const match = document.cookie.match(/(?:^|;\s*)dtu_device_id=([^;]+)/);
    if (match && match[1] && match[1].startsWith("dtu_hw_")) {
      try {
        localStorage.setItem("dtu_device_id", match[1]);
      } catch (e) {}
      return match[1];
    }
  } catch (e) {}

  // 3. Compute deterministic hardware fingerprint
  const components: (string | number)[] = [];

  // WebGL Unmasked GPU Renderer & Vendor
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
  } catch (e) {}

  // Physical Screen Metrics (quantize devicePixelRatio to nearest 0.5 to tolerate browser zoom)
  try {
    components.push(window.screen.width || 1920);
    components.push(window.screen.height || 1080);
    components.push(window.screen.colorDepth || 24);
    const dpr = window.devicePixelRatio || 1;
    components.push(Math.round(dpr * 2) / 2);
  } catch (e) {}

  // Hardware Concurrency & Memory
  try {
    components.push(navigator.hardwareConcurrency || 4);
    components.push((navigator as any).deviceMemory || 8);
    components.push(navigator.platform || "");
  } catch (e) {}

  // Canvas 2D Text Rasterization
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
  } catch (e) {}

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
  const finalId = `dtu_hw_${hex1}_${hex2}`;

  // Persist into localStorage and Cookie so it NEVER changes on reload!
  try {
    localStorage.setItem("dtu_device_id", finalId);
    document.cookie = `dtu_device_id=${finalId}; path=/; max-age=31536000; SameSite=Lax`;
  } catch (e) {}

  return finalId;
}
