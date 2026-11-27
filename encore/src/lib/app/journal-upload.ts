import { supabase } from "@/integrations/supabase/client";
export async function uploadJournalImage(file: File, userId: string) {
  if (!file.type.startsWith("image/") || file.size > 20 * 1024 * 1024)
    throw new Error("Choose an image smaller than 20 MB.");
  const bitmap = await createImageBitmap(file);
  const ratio = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * ratio);
  canvas.height = Math.round(bitmap.height * ratio);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Image compression unavailable.");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (v) => (v ? resolve(v) : reject(new Error("Image compression failed."))),
      "image/webp",
      0.82,
    ),
  );
  const path = `${userId}/${crypto.randomUUID()}.webp`;
  const r = await supabase.storage
    .from("encore-journal-media")
    .upload(path, blob, { contentType: "image/webp" });
  if (r.error) throw new Error("Journal image upload failed.");
  return path;
}
