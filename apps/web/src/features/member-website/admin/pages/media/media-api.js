import { api } from "../../../../../shared/api/client.js";

export async function uploadMedia(values) {
  const file = values.get("file");
  const signed = await api("/admin/media/sign", {
    method: "POST",
    body: JSON.stringify({
      name: file.name,
      mimeType: file.type,
      bytes: file.size,
      alt: values.get("alt"),
      caption: values.get("caption"),
    }),
  });
  const upload = new FormData();
  upload.set("file", file);
  for (const [key, value] of Object.entries(signed.params))
    upload.set(key, String(value));
  upload.set("signature", signed.signature);
  upload.set("api_key", signed.apiKey);
  const result = await fetch(
    "https://api.cloudinary.com/v1_1/" + signed.cloudName + "/image/upload",
    { method: "POST", body: upload },
  );
  if (!result.ok) throw new Error("Media upload failed");
  await api("/admin/media/" + signed.asset.id + "/complete", {
    method: "POST",
    body: "{}",
  });
}
