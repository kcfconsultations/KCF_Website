import "dotenv/config";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolvePublicContent } from "../src/features/public-website/content/static-content.js";

const source = new URL(
  "../src/features/public-website/content/published-seed.json",
  import.meta.url,
);
let entries = JSON.parse(await readFile(source, "utf8"));

if (process.env.PUBLIC_API_URL) {
  const response = await fetch(
    process.env.PUBLIC_API_URL.replace(/\/$/, "") + "/api/v1/public/site",
    { signal: AbortSignal.timeout(20000), cache: "no-store" },
  );
  if (!response.ok)
    throw new Error(
      "Published-content fetch failed; keep the previous deployment",
    );
  const snapshot = await response.json();
  if (
    !Array.isArray(snapshot.entries) ||
    !snapshot.entries.some((e) => e.type === "site-settings") ||
    !snapshot.entries.some((e) => e.type === "page" && e.slug === "home")
  )
    throw new Error("Incomplete content snapshot");
  entries = snapshot.entries;
}

entries = resolvePublicContent(entries);

if (process.env.PUBLIC_SITE_URL) {
  const publicSiteUrl = new URL(process.env.PUBLIC_SITE_URL);
  if (
    !["http:", "https:"].includes(publicSiteUrl.protocol) ||
    publicSiteUrl.username ||
    publicSiteUrl.password ||
    publicSiteUrl.pathname !== "/" ||
    publicSiteUrl.search ||
    publicSiteUrl.hash
  )
    throw new Error("PUBLIC_SITE_URL must be an HTTP(S) origin");
  const site = entries.find((entry) => entry.type === "site-settings");
  if (site)
    site.payload = {
      ...site.payload,
      url: publicSiteUrl.origin,
    };
}

for (const entry of entries) {
  if (
    entry.type === "simulator-case" &&
    entry.payload.steps.some((s) =>
      s.options.some((o) => "correct" in o || "feedback" in o),
    )
  )
    throw new Error("Public snapshot contains simulator answers");
  if (
    entry.type === "connect-page" &&
    "notificationRecipients" in entry.payload
  )
    throw new Error("Public snapshot contains private recipients");
}

await mkdir(new URL("../../../.cache/", import.meta.url), { recursive: true });
await writeFile(
  new URL("../../../.cache/published-seed.json", import.meta.url),
  JSON.stringify(entries),
);
console.log(
  process.env.PUBLIC_API_URL
    ? "Fetched published content snapshot"
    : "Using checked-in public fallback snapshot",
);
