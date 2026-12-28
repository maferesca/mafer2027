export interface VisionItem {
  id: string;
  /** Foto JPEG reducida, o null si es una frase. */
  image: string | null;
  text: string;
}
/** Tope en pantalla; los respaldos admiten más para poder unir dos tableros. */
export const boardLimit = 24;
export const imageLimit = 300_000;
export const textLimit = 120;
export function validVision(value: unknown): value is VisionItem[] {
  return (
    Array.isArray(value) &&
    value.length <= boardLimit * 4 &&
    new Set(value.map((v) => v?.id)).size === value.length &&
    value.every(
      (v) =>
        !!v &&
        typeof v === "object" &&
        Object.keys(v).sort().join(",") === "id,image,text" &&
        typeof v.id === "string" &&
        v.id.length > 0 &&
        v.id.length <= 100 &&
        typeof v.text === "string" &&
        v.text.length <= textLimit &&
        (v.image === null
          ? v.text.trim().length > 0
          : typeof v.image === "string" &&
            v.image.length <= imageLimit &&
            /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(v.image)),
    )
  );
}
/** Mueve un elemento un lugar hacia atrás (-1) o hacia adelante (1). */
export function moveItem(items: VisionItem[], id: string, by: -1 | 1) {
  const from = items.findIndex((v) => v.id === id);
  const to = from + by;
  if (from < 0 || to < 0 || to >= items.length) return items;
  const next = [...items];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}
