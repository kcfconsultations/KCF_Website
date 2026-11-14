import assert from "node:assert/strict";
import { test } from "node:test";
import {
  changeSettingLifecycle,
  createDraftSetting,
  publishSetting,
  settingHistory,
  updateDraftSetting,
} from "../apps/api/src/modules/settings/settings.service.js";
import templates from "../apps/api/src/db/seed-content.json" with { type: "json" };
import type { UnitOfWork } from "../apps/api/src/uow.js";

const actor = { id: "editor-id", role: "editor" as const };

function makeStore(type: string | undefined) {
  let transactions = 0;
  const store = {
    content: {
      async findEntryTypeById() {
        return type;
      },
      async findEntryDeletedState() {
        return { deleted_at: null };
      },
      async listRevisionsWithAttribution() {
        return [];
      },
    },
    async recordAudit() {},
    async enqueueJob() {},
    async transaction() {
      transactions += 1;
      throw new Error("Unexpected mutation");
    },
  } as unknown as UnitOfWork;
  return { store, transactions: () => transactions };
}

test("settings endpoints reject content IDs before history or mutation", async () => {
  for (const type of ["team", undefined]) {
    const { store, transactions } = makeStore(type);
    await assert.rejects(
      settingHistory(store, actor, "entry-id"),
      { status: 404, message: "Settings entry not found" },
    );
    await assert.rejects(
      publishSetting(store, actor, "entry-id", { expectedVersion: 1 }, "publish"),
      { status: 404, message: "Settings entry not found" },
    );
    await assert.rejects(
      changeSettingLifecycle(store, actor, "entry-id", 1, "archive"),
      { status: 404, message: "Settings entry not found" },
    );
    assert.equal(transactions(), 0);
  }
});

test("settings history still accepts a settings entry", async () => {
  const { store } = makeStore("radar-hotspot");
  assert.deepEqual(await settingHistory(store, actor, "entry-id"), []);
});

test("required singleton settings cannot be saved disabled", async () => {
  const site = templates.find((entry) => entry.type === "site-settings")!;
  let writes = 0;
  const entry = {
    id: "entry-id",
    type: "site-settings",
    slug: "site",
    version: 1,
    archived_at: null,
    deleted_at: null,
    created_at: new Date(),
  };
  const store = {
    content: {
      async findEntryForUpdate() {
        return entry;
      },
      async updateEntryVersion() {
        writes += 1;
      },
      async insertDraftRevision() {
        writes += 1;
      },
    },
    async recordAudit() {},
    async enqueueJob() {},
    async transaction(fn: (tx: unknown) => Promise<unknown>) {
      return fn(this);
    },
  } as unknown as UnitOfWork;
  const owner = { id: "owner-id", role: "owner" as const };
  await assert.rejects(
    createDraftSetting(store, owner, {
      type: "site-settings",
      slug: "site",
      payload: site.payload,
      order: 0,
      enabled: false,
    }),
    { status: 422, message: /Required settings must remain enabled/ },
  );
  await assert.rejects(
    updateDraftSetting(store, owner, "entry-id", {
      payload: site.payload,
      order: 0,
      enabled: false,
      expectedVersion: 1,
    }),
    { status: 422, message: /Required settings must remain enabled/ },
  );
  assert.equal(writes, 0);
});
