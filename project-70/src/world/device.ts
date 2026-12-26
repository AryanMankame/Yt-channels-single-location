/**
 * What this device can probably carry, asked once and without loading three.js.
 * It is only a first guess: the frame governor corrects it while running.
 */
let known: { webgl: boolean; gpu: string } | undefined;

export function device(): { webgl: boolean; gpu: string } {
  if (known) return known;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return (known = { webgl: false, gpu: "" });
    // Firefox gives the name directly and warns about the extension.
    const info = /firefox/i.test(navigator.userAgent) ? null : gl.getExtension("WEBGL_debug_renderer_info");
    const gpu = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return (known = { webgl: true, gpu });
  } catch {
    return (known = { webgl: false, gpu: "" });
  }
}

/** Drawing on the processor instead of a graphics chip. It would work, at two frames a second. */
export const isSoftware = (gpu: string) => /swiftshader|llvmpipe|softpipe|software|basic render/i.test(gpu);

export function firstGuess(gpu: string, memory: number | undefined): "low" | "mid" {
  const adreno = /adreno[^\d]*(\d{3})/i.exec(gpu);
  if (adreno) return Number(adreno[1]) >= 640 ? "mid" : "low";
  const mali = /mali-(g|t)(\d+)/i.exec(gpu);
  if (mali) return mali[1]!.toLowerCase() === "g" && (Number(mali[2]) >= 100 || (Number(mali[2]) >= 71 && Number(mali[2]) < 100)) ? "mid" : "low";
  if (/powervr|videocore|intel.*(hd|uhd) graphics/i.test(gpu)) return "low";
  return (memory ?? 8) <= 3 ? "low" : "mid";
}
