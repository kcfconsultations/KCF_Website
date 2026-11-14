import { test, expect } from "@playwright/test";

for (const theme of ["light", "dark"]) {
  test(`settings retain shared payload and ticker controls in ${theme}`, async ({
    page,
  }) => {
    await page.addInitScript(
      (value) => localStorage.setItem("kcf_workspace_theme", value),
      theme,
    );
    const site = {
      id: "site",
      type: "site-settings",
      slug: "site",
      order: 0,
      enabled: true,
      version: 1,
      status: "draft",
      payload: {
        eventCta: { label: "Join", enabled: false, url: "https://example.com" },
        socialLinks: [],
        footerContacts: [],
      },
    };
    const ticker = {
      ...site,
      id: "ticker",
      type: "ticker-config",
      slug: "ticker",
      payload: {
        enabled: true,
        disclosure: "Delayed",
        indianSymbols: [],
        usSymbols: [],
      },
    };
    const saved: any[] = [];
    await page.route("**/api/v1/**", async (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path.endsWith("/admin/me"))
        return route.fulfill({ json: { id: "owner", role: "owner" } });
      if (route.request().method() === "PUT") {
        const body = route.request().postDataJSON();
        saved.push(body);
        return route.fulfill({
          json: {
            id: path.endsWith("ticker") ? "ticker" : "site",
            version: 2,
            revision: { payload: body.payload },
          },
        });
      }
      if (path.endsWith("/admin/settings"))
        return route.fulfill({ json: [site, ticker] });
      return route.fulfill({ json: [] });
    });
    await page.goto("/admin/settings?section=ticker");
    await page.getByLabel("Add Indian stock symbol").fill("tcs");
    await page.getByLabel("Add Indian stock symbol").press("Enter");
    await page.getByLabel("Add US stock symbol").fill("aapl");
    await page.getByLabel("Add US stock symbol").press("Enter");
    await page.getByRole("button", { name: "Save draft", exact: true }).click();
    await expect.poll(() => saved.length).toBe(1);
    expect(saved[0].payload.indianSymbols).toEqual(["TCS"]);
    expect(saved[0].payload.usSymbols).toEqual(["AAPL"]);
    expect(saved[0].payload.disclosure).toBe("Delayed");
    await expect(
      page.getByRole("button", { name: "Publish saved revision" }),
    ).toBeVisible();
  });
}

test("portrait upload preserves old value on failure and allows same-file retry", async ({
  page,
}) => {
  let completeCalls = 0;
  let fail = true;
  await page.route("**/api.cloudinary.com/**", (route) =>
    route.fulfill({ status: fail ? 503 : 200, json: {} }),
  );
  await page.route("**/api/v1/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/admin/me"))
      return route.fulfill({ json: { id: "owner", role: "owner" } });
    if (path.endsWith("/media/sign"))
      return route.fulfill({
        json: {
          params: {},
          signature: "test",
          apiKey: "test",
          cloudName: "test",
          asset: { id: "asset" },
        },
      });
    if (path.endsWith("/complete")) {
      completeCalls++;
      return route.fulfill({
        json: { id: "asset", url: "https://example.com/photo.png" },
      });
    }
    return route.fulfill({ json: [] });
  });
  await page.goto("/admin/content");
  await page.getByRole("button", { name: "Add member", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Add member", exact: true });
  const file = {
    name: "portrait.png",
    mimeType: "image/png",
    buffer: Buffer.from("fixture"),
  };
  await dialog.locator('input[type="file"]').setInputFiles(file);
  await expect(page.getByRole("alert")).toContainText("Upload failed");
  expect(completeCalls).toBe(0);
  fail = false;
  await dialog.locator('input[type="file"]').setInputFiles(file);
  await expect(dialog.getByAltText("Uploaded member portrait")).toHaveAttribute(
    "src",
    "https://example.com/photo.png",
  );
  expect(completeCalls).toBe(1);
  fail = true;
  await dialog.locator('input[type="file"]').setInputFiles(file);
  await expect(page.getByRole("alert")).toContainText("Upload failed");
  await expect(dialog.getByAltText("Uploaded member portrait")).toHaveAttribute(
    "src",
    "https://example.com/photo.png",
  );
  expect(completeCalls).toBe(1);
});
