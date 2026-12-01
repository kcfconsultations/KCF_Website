import {
  contentTypes,
  publicPayload,
  type ContentType,
  type PublicContentEntry,
} from "@kcf/contracts";
import { notFound } from "../../../shared/errors.js";
import {
  resolveScope,
  resolveUnitOfWork,
  type ScopeInput,
  type StoreInput,
} from "../../../uow.js";
import type { Actor } from "../../auth/auth.types.js";
import { requireOwner } from "../../auth/authorization.js";
import type { PublishedContentRecord } from "../repositories/content.repository.js";

const activeContentTypes = new Set<string>(contentTypes);
const activePageSlugs = new Set(["home", "members", "connect"]);

export async function published(
  store: ScopeInput,
  type?: string,
): Promise<PublishedContentRecord[]> {
  return resolveScope(store).content.listPublished(type);
}

export async function publicEntries<T extends ContentType = ContentType>(
  store: ScopeInput,
  type?: T,
): Promise<PublicContentEntry<T>[]> {
  return (await published(store, type))
    .filter(
      (r) =>
        r.enabled &&
        activeContentTypes.has(r.type) &&
        (r.type !== "page" || activePageSlugs.has(r.slug)),
    )
    .map((r) => ({
      ...r,
      payload: publicPayload(r.type, r.payload),
    })) as PublicContentEntry<T>[];
}

export async function listAdminContent(
  store: StoreInput,
  actor: Actor,
  includeDeleted: boolean,
  types?: string[],
) {
  if (includeDeleted) requireOwner(actor);
  return resolveUnitOfWork(store).content.listAdminEntries(
    includeDeleted,
    types,
  );
}

export async function getPublicSiteBundle(store: ScopeInput) {
  const scope = resolveScope(store);
  const entries = await publicEntries(scope);
  const serialized = JSON.stringify(entries);
  const media = (await scope.media.listReadyPublicMedia()).filter((m) =>
    serialized.includes(JSON.stringify(m.url)),
  );
  return {
    entries: [
      ...entries,
      ...media.map((payload) => ({
        type: "media",
        slug: payload.url,
        order: 0,
        enabled: true,
        payload,
      })),
    ],
  };
}

export async function getPublicPageBySlug(store: ScopeInput, slug: string) {
  const entry = (await publicEntries(store, "page")).find(
    (p) => p.slug === slug && p.payload.enabled,
  );
  if (!entry) throw notFound("Page not found");
  return entry;
}

export async function searchPublicMembers(
  store: ScopeInput,
  filters: { q?: string; type?: string; team?: string; offset: number },
) {
  let entries = await publicEntries(store, "member");
  const q = String(filters.q || "")
    .slice(0, 200)
    .toLowerCase();
  if (q) {
    entries = entries.filter((e) =>
      JSON.stringify(e.payload).toLowerCase().includes(q),
    );
  }
  if (filters.type) {
    entries = entries.filter((e) => e.payload.memberType === filters.type);
  }
  const team = filters.team;
  if (team) {
    entries = entries.filter((e) => e.payload.teamSlugs.includes(team));
  }
  return {
    entries: entries.slice(filters.offset, filters.offset + 50),
    total: entries.length,
  };
}
