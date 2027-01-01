import { db } from "./supabase";

/** Makes a photo small enough to send, as a JPEG. Drawing it again also drops the location phones put in their photos. */
async function shrink(file: File, longest: number) {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => { throw new Error("That photo can’t be opened here. Try a JPG or PNG."); });
  const by = Math.min(1, longest / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * by));
  canvas.height = Math.max(1, Math.round(bitmap.height * by));
  const pen = canvas.getContext("2d")!;
  pen.fillStyle = "#fff";
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85));
  if (!blob) throw new Error("That photo can’t be opened here. Try a JPG or PNG.");
  return { blob, width: canvas.width, height: canvas.height };
}

/** Uploads to a bucket and returns where it went. "folder" is the user's id for shop photos, and the request's id for chat photos. */
export async function upload(bucket: "photos" | "chat", folder: string, file: File, longest = 1600) {
  const { blob, width, height } = await shrink(file, longest);
  const path = `${folder}/${crypto.randomUUID()}.jpg`;
  const { error } = await db().storage.from(bucket).upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
  if (error) { console.error(error); throw new Error("The photo couldn’t be uploaded. Try again."); }
  return { path, width, height };
}
