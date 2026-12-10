import { MAX_PLAN_BYTES } from "../registration-options";
import type { FloorPlan, FloorPlanMime } from "../registration-types";

const fileTypes: Record<string, FloorPlanMime> = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", pdf: "application/pdf",
};

function matchesFormat(mime: FloorPlanMime, bytes: Uint8Array) {
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.slice(start, end));
  if (mime === "application/pdf") return ascii(0, 5) === "%PDF-";
  if (mime === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mime === "image/png") return [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => bytes[index] === byte);
  return ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP";
}

export async function readFloorPlan(file: File, reader: FileReader, progress: (value: number) => void, signal: AbortSignal): Promise<FloorPlan> {
  const extension = file.name.split(".").at(-1)?.toLowerCase() ?? "";
  const mime = Object.hasOwn(fileTypes, extension) ? fileTypes[extension] : undefined;
  if (!mime || (file.type && file.type !== mime && file.type !== "application/octet-stream")) {
    throw new Error("Choose a JPG, JPEG, PNG, WEBP, or PDF floor plan.");
  }
  if (!file.size || file.size > MAX_PLAN_BYTES) throw new Error("Choose a floor plan between 1 byte and 1 MB.");
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (!matchesFormat(mime, bytes)) throw new Error("The file contents do not match the selected floor plan format.");
  signal.throwIfAborted();
  const data = await new Promise<string>((resolve, reject) => {
    const cancel = () => reader.abort();
    signal.addEventListener("abort", cancel, { once: true });
    reader.onprogress = (event) => {
      if (event.lengthComputable) progress(Math.round(event.loaded / event.total * 100));
    };
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read the floor plan. Choose the file again."));
    reader.onabort = () => reject(new DOMException("Floor plan reading cancelled.", "AbortError"));
    reader.onloadend = () => signal.removeEventListener("abort", cancel);
    reader.readAsDataURL(new Blob([file], { type: mime }));
  });
  return { name: file.name, mime, size: file.size, data };
}
