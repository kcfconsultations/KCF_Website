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

test("publishSetting returns the authoritative updated entry from the transaction", async () => {
  const site = templates.find((entry) => entry.type === "site-settings")!;
  const owner = { id: "owner-id", role: "owner" as const };
  let version = 11;
  let publishedPayload = site.payload;
  const store = {
    content: {
      async findEntryTypeById() {
        return "site-settings";
      },
      async findEntryForUpdate() {
        return {
          id: "site-id",
          type: "site-settings",
          slug: "site",
          version,
          archived_at: null,
          deleted_at: null,
          created_at: new Date(),
        };
      },
      async findPublishedRevision() {
        return undefined;
      },
      async findTargetRevision() {
        return {
          id: "rev-11",
          entry_id: "site-id",
          version: 11,
          schema_version: 1,
          payload: site.payload,
          ordering: 0,
          enabled: true,
          status: "draft",
          author: owner.id,
          author_email: "owner@example.com",
          publisher: null,
          publisher_email: null,
          actor: owner.id,
          actor_email: "owner@example.com",
          action: "save-draft",
          source_revision_id: null,
          created_at: new Date(),
          published_at: null,
        };
      },
      async archivePublishedRevisions() {},
      async findActorEmail() {
        return "owner@example.com";
      },
      async insertLifecycleRevision(input: { payload: unknown }) {
        publishedPayload = input.payload as typeof site.payload;
      },
      async updateEntryVersion(_id: string, nextVersion: number) {
        version = nextVersion;
      },
      async findAdminEntryById(id: string) {
        return {
          id,
          type: "site-settings",
          slug: "site",
          version,
          archived_at: null,
          deleted_at: null,
          created_at: new Date(),
          payload: publishedPayload,
          order: 0,
          enabled: true,
          status: "published",
          revision_id: "rev-12",
        };
      },
    },
    media: {
      async hasReadyAccessibleAssetWithAlt() {
        return true;
      },
    },
    async recordAudit() {},
    async enqueueJob() {},
    async transaction(fn: (tx: unknown) => Promise<unknown>) {
      return fn(this);
    },
  } as unknown as UnitOfWork;

  const result = await publishSetting(
    store,
    owner,
    "site-id",
    { expectedVersion: 11 },
    "publish",
  );
  assert.equal(result.id, "site-id");
  assert.equal(result.version, 12);
  assert.equal(result.entry?.version, 12);
  assert.equal(result.entry?.status, "published");
  assert.deepEqual(result.entry?.payload, site.payload);
});
