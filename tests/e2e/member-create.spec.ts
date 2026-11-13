import { test, expect } from "@playwright/test";

for (const role of ["owner", "editor"]) {
  test(`member popup creation and invitation recovery for ${role}`, async ({ page }) => {
    let saves = 0;
    const invitations: unknown[] = [];
    await page.route("**/api/v1/**", async (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path.endsWith("/admin/me")) return route.fulfill({ json: { id: "test", name: "Tester", role } });
      if (path.endsWith("/admin/content") && route.request().method() === "POST") {
        saves++;
        const body = route.request().postDataJSON();
        return route.fulfill({ json: { id: "saved-member", version: 1, revision: { payload: body.payload } } });
      }
      if (path.endsWith("/admin/invites")) {
        invitations.push(route.request().postDataJSON());
        return invitations.length === 1
          ? route.fulfill({ status: 503, json: { error: { message: "Please retry" } } })
          : route.fulfill({ status: 201 });
      }
      return route.fulfill({ json: [] });
    });
    await page.goto("/admin/content");
    await page.getByRole("button", { name: "Add member", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Add member", exact: true });
    await expect(dialog).toBeVisible();
    await dialog.getByLabel("name", { exact: true }).fill("Popup Member");
    await dialog.getByLabel("role", { exact: true }).fill("Consultant");
    await expect(dialog.getByLabel("Member Type")).toHaveValue("");
    const invite = dialog.getByRole("button", { name: "Create member and send access invitation" });
    if (role === "owner") {
      await expect(invite).toBeDisabled();
      await dialog.getByLabel("Member Type").selectOption("leadership");
      await dialog.getByLabel("KIIT Email").fill("popup@kiit.ac.in");
      await expect(invite).toBeEnabled();
      await invite.click();
      await expect(page.getByRole("alert")).toContainText("Member draft saved");
      await page.getByRole("button", { name: "Retry access invitation" }).click();
      await expect(page.getByRole("dialog")).not.toBeVisible();
      expect(saves).toBe(1);
      expect(invitations).toEqual(Array(2).fill({ email: "popup@kiit.ac.in", role: "editor", rejectPending: true }));
    } else {
      await expect(invite).toHaveCount(0);
      // Dismissal must keep the form when the user rejects discarding edits.
      await page.keyboard.press("Escape");
      const confirmDialog = page.getByRole("dialog", { name: "Discard unsaved changes?", exact: true });
      await expect(confirmDialog).toBeVisible();
      await confirmDialog.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(confirmDialog).not.toBeVisible();
      await expect(dialog).toBeVisible();
      await page.setViewportSize({ width: 390, height: 844 });
      await dialog.getByRole("button", { name: "Create member", exact: true }).click();
      await expect(dialog).not.toBeVisible();
      expect(saves).toBe(1);
      expect(invitations).toHaveLength(0);
    }
  });
}

test("permanently deleting a member entry removes it without crashing the workspace", async ({ page }) => {
  const entries = [
    {
      id: "member-deleted-1",
      type: "member",
      slug: "deleted-member",
      order: 0,
      enabled: true,
      version: 2,
      status: "draft",
      archived_at: null,
      deleted_at: "2026-01-01T00:00:00.000Z",
      payload: {
        name: "Deleted Member",
        role: "Consultant",
        memberType: "executive",
        teamSlugs: [],
      },
    },
    {
      id: "member-active-1",
      type: "member",
      slug: "active-member",
      order: 1,
      enabled: true,
      version: 1,
      status: "published",
      archived_at: null,
      deleted_at: null,
      payload: {
        name: "Active Member",
        role: "Senior Consultant",
        memberType: "senior-executive",
        teamSlugs: [],
      },
    },
  ];

  await page.route("**/api/v1/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    if (path.endsWith("/admin/me")) {
      return route.fulfill({ json: { id: "owner-1", name: "Owner", role: "owner" } });
    }
    if (path.endsWith("/admin/content") && route.request().method() === "GET") {
      return route.fulfill({ json: entries });
    }
    if (path.endsWith("/admin/content/member-deleted-1/revisions")) {
      return route.fulfill({ json: [] });
    }
    if (path.endsWith("/admin/content/member-deleted-1") && route.request().method() === "DELETE") {
      const idx = entries.findIndex((item) => item.id === "member-deleted-1");
      if (idx !== -1) entries.splice(idx, 1);
      return route.fulfill({
        json: { id: "member-deleted-1", version: 2, permanentlyDeleted: true },
      });
    }
    return route.fulfill({ json: [] });
  });

  await page.goto("/admin/content");
  await page.getByRole("button", { name: "Deleted (1)", exact: true }).click();
  const deletedPanel = page.locator('[data-entry-key="member-deleted-1"]');
  await expect(deletedPanel).toBeVisible();
  await deletedPanel.locator(":scope > summary").click();
  await deletedPanel.getByRole("button", { name: "Delete permanently", exact: true }).click();

  const confirmDialog = page.getByRole("dialog", { name: "Permanently delete entry?", exact: true });
  await expect(confirmDialog).toBeVisible();
  await confirmDialog.getByRole("button", { name: "Delete permanently", exact: true }).click();

  await expect(confirmDialog).not.toBeVisible();
  await expect(deletedPanel).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Deleted (0)", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Active (1)", exact: true }).click();
  await expect(page.locator('[data-entry-key="member-active-1"]')).toBeVisible();
});
