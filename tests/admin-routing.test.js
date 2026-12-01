import assert from "node:assert/strict";
import test from "node:test";
import {
  ADMIN_DASHBOARD_PATH,
  ADMIN_LOGIN_PATH,
  createLoginPath,
  safeAdminReturnTo,
} from "../apps/web/src/features/member-website/admin/config/routes.js";

const origin = "https://kcfkiit.in";

test("admin login paths preserve valid protected destinations", () => {
  const target = "/admin/content?section=teams#editor";
  assert.equal(
    createLoginPath(target),
    "/admin/login?returnTo=%2Fadmin%2Fcontent%3Fsection%3Dteams%23editor",
  );
  assert.equal(safeAdminReturnTo(target, origin), target);
});

test("admin login paths reject unsafe or unknown return destinations", () => {
  for (const value of [
    null,
    "",
    "https://example.com/admin/content",
    "//example.com/admin/content",
    "/events",
    ADMIN_LOGIN_PATH,
    "/admin/unknown",
    "not-a-path",
  ])
    assert.equal(safeAdminReturnTo(value, origin), ADMIN_DASHBOARD_PATH);
});
