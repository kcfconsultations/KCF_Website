import { resolveUnitOfWork, type StoreInput } from "../../uow.js";

// Only include content that is actually managed in the current admin workspace.
const managedTypes = [
  "member",
  "team",
  "case-study",
  "simulator-case",
  "radar-hotspot",
  "site-settings",
  "ticker-config",
];

export async function dashboard(store: StoreInput, owner: boolean) {
  const repo = resolveUnitOfWork(store).dashboard;
  const [counts, drafts, recent, inquiries, media, settings, jobs] =
    await Promise.all([
      repo.countContentByType(managedTypes),
      repo.listRecentDrafts(managedTypes),
      repo.listRecentPublished(managedTypes),
      repo.countNewInquiries(),
      repo.getMediaSummary(),
      repo.getPublishedSiteSettingsSummary(),
      owner ? repo.countJobsByStatus() : Promise.resolve([]),
    ]);

  return {
    counts,
    drafts,
    recent,
    inquiries,
    media,
    settings,
    jobs,
    updatedAt: new Date().toISOString(),
  };
}
