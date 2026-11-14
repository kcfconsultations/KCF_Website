import { mediaInput } from "@kcf/contracts";
import { api } from "../../../shared/api/client.js";

/** Upload a permitted image and return the server-verified asset. No UI effects. */
export async function uploadMedia({ file, alt = "", caption = "" }) {
  if (!file) throw new Error("Choose an image to upload.");
  const metadata = mediaInput.parse({
    name: file.name,
    mimeType: file.type,
    bytes: file.size,
    alt,
    caption,
  });
  const signed = await api("/admin/media/sign", {
    method: "POST",
    body: JSON.stringify(metadata),
  });
  const body = new FormData();
  body.set("file", file);
  for (const [key, value] of Object.entries(signed.params))
    body.set(key, String(value));
  body.set("signature", signed.signature);
  body.set("api_key", signed.apiKey);
  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${signed.cloudName}/image/upload`,
    { method: "POST", body },
  );
  if (!response.ok) throw new Error("Failed to upload image to cloud storage");
  return api(`/admin/media/${signed.asset.id}/complete`, {
    method: "POST",
    body: "{}",
  });
}
