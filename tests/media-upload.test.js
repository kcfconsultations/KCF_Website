import assert from "node:assert/strict";
import { test, before, after } from "node:test";
import { createServer } from "vite";
import { fileURLToPath } from "node:url";
let vite, uploadMedia;
before(async () => {
  vite = await createServer({
    root: fileURLToPath(new URL("../apps/web/", import.meta.url)),
    server: { middlewareMode: true, watch: null, hmr: false },
    appType: "custom",
  });
  ({ uploadMedia } = await vite.ssrLoadModule(
    "/src/features/member-website/lib/media-upload.js",
  ));
});
after(async () => {
  await vite?.close();
});

test("upload validates before signing and only returns a completed asset", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  let failure = "";
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    const stage = url.endsWith("/sign")
      ? "sign"
      : url.endsWith("/complete")
        ? "complete"
        : "provider";
    if (failure === stage)
      return new Response(JSON.stringify({ error: "Unavailable" }), {
        status: 503,
        headers: { "Content-Type": "application/json" },
      });
    const body =
      stage === "sign"
        ? {
            params: { timestamp: 1 },
            signature: "signature",
            apiKey: "key",
            cloudName: "cloud",
            asset: { id: "asset" },
          }
        : stage === "complete"
          ? { id: "asset", url: "https://example.com/image.png" }
          : {};
    return new Response(JSON.stringify(body), {
      headers: { "Content-Type": "application/json" },
    });
  };
  try {
    await assert.rejects(
      uploadMedia({ file: new File(["x"], "bad.txt", { type: "text/plain" }) }),
    );
    assert.equal(calls.length, 0);
    const file = new File(["x"], "photo.png", { type: "image/png" });
    for (const stage of ["sign", "provider", "complete"]) {
      failure = stage;
      calls.length = 0;
      await assert.rejects(
        uploadMedia({ file, alt: "Photo", caption: "Caption" }),
      );
      assert.equal(calls.length, { sign: 1, provider: 2, complete: 3 }[stage]);
    }
    failure = "";
    calls.length = 0;
    assert.deepEqual(
      await uploadMedia({ file, alt: "Photo", caption: "Caption" }),
      { id: "asset", url: "https://example.com/image.png" },
    );
    assert.equal(calls.length, 3);
    assert.equal(JSON.parse(calls[0].options.body).alt, "Photo");
    assert.equal(calls[1].options.body.get("signature"), "signature");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
