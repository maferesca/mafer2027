import { imageLimit } from "./board";
/** Reduce la foto en el teléfono antes de guardarla; nunca sale de aquí. */
export async function readPhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
    } catch {
      throw new Error("No se pudo abrir esa foto. Prueba con otra.");
    }
    for (const [side, quality] of [
      [900, 0.78],
      [720, 0.7],
      [540, 0.6],
      [400, 0.5],
    ]) {
      const scale = Math.min(
        1,
        side / Math.max(image.naturalWidth, image.naturalHeight),
      );
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext("2d");
      if (!context) break;
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL("image/jpeg", quality);
      if (data.startsWith("data:image/jpeg") && data.length <= imageLimit)
        return data;
    }
    throw new Error("No se pudo preparar esa foto. Prueba con otra.");
  } finally {
    URL.revokeObjectURL(url);
  }
}
