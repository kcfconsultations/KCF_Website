import {
  getDrizzle,
  schema,
  type Database,
  type Queryable,
} from "./db/index.js";
import {
  createDrizzleAdministratorsRepository,
  type AdministratorsRepository,
} from "./modules/administrators/administrators.repository.js";
import {
  createDrizzleAuditRepository,
  type AuditRepository,
} from "./modules/audit/audit.repository.js";
import {
  createDrizzleAuthRepository,
  type AuthRepository,
} from "./modules/auth/auth.repository.js";
import {
  createDrizzleContentRepository,
  type ContentRepository,
} from "./modules/content/repositories/content.repository.js";
import {
  createDrizzleDashboardRepository,
  type DashboardRepository,
} from "./modules/dashboard/dashboard.repository.js";
import {
  createDrizzleEventsRepository,
  type EventsRepository,
} from "./modules/events/events.repository.js";
import {
  createDrizzleEventAuthRepository,
  type EventAuthRepository,
} from "./modules/events/event-auth.repository.js";
import {
  createDrizzleInquiriesRepository,
  type InquiriesRepository,
} from "./modules/inquiries/inquiries.repository.js";
import {
  createDrizzleJobsRepository,
  type JobsRepository,
} from "./modules/jobs/jobs.repository.js";
import {
  createDrizzleMediaRepository,
  type MediaRepository,
} from "./modules/media/media.repository.js";
import {
  createDrizzleTasksRepository,
  type TasksRepository,
} from "./modules/tasks/repositories/tasks.repository.js";
import {
  createDrizzleSecurityRepository,
  type SecurityRepository,
} from "./shared/security.js";

export interface Repositories {
  readonly administrators: AdministratorsRepository;
  readonly audit: AuditRepository;
  readonly auth: AuthRepository;
  readonly content: ContentRepository;
  readonly dashboard: DashboardRepository;
  readonly events: EventsRepository;
  readonly eventAuth: EventAuthRepository;
  readonly inquiries: InquiriesRepository;
  readonly jobs: JobsRepository;
  readonly media: MediaRepository;
  readonly security: SecurityRepository;
  readonly tasks: TasksRepository;
}

export interface TransactionalScope extends Repositories {
  recordAudit(
    actor: string,
    action: string,
    resource: string,
    before?: unknown,
    after?: unknown,
    ipHash?: string | null,
  ): Promise<void>;
  enqueueJob(type: string, payload: unknown): Promise<void>;
}

export interface UnitOfWork extends TransactionalScope {
  ping(): Promise<void>;
  transaction<T>(fn: (tx: TransactionalScope) => Promise<T>): Promise<T>;
}

export type StoreInput = UnitOfWork | Database;
export type ScopeInput = StoreInput | TransactionalScope | Queryable;

export function isTransactionalScope(
  store: ScopeInput,
): store is TransactionalScope {
  return (
    typeof (store as TransactionalScope).recordAudit === "function" &&
    typeof (store as TransactionalScope).enqueueJob === "function"
  );
}

export function resolveScope(store: ScopeInput): TransactionalScope {
  return isTransactionalScope(store) ? store : createDrizzleScope(store);
}

export function createDrizzleScope(session: Queryable): TransactionalScope {
  let administrators: AdministratorsRepository | undefined;
  let auditRepo: AuditRepository | undefined;
  let authRepo: AuthRepository | undefined;
  let content: ContentRepository | undefined;
  let dashboard: DashboardRepository | undefined;
  let events: EventsRepository | undefined;
  let eventAuth: EventAuthRepository | undefined;
  let inquiries: InquiriesRepository | undefined;
  let jobs: JobsRepository | undefined;
  let media: MediaRepository | undefined;
  let security: SecurityRepository | undefined;
  let tasks: TasksRepository | undefined;

  return {
    get administrators() {
      return (administrators ??=
        createDrizzleAdministratorsRepository(session));
    },
    get audit() {
      return (auditRepo ??= createDrizzleAuditRepository(session));
    },
    get auth() {
      return (authRepo ??= createDrizzleAuthRepository(session));
    },
    get content() {
      return (content ??= createDrizzleContentRepository(session));
    },
    get dashboard() {
      return (dashboard ??= createDrizzleDashboardRepository(session));
    },
    get events() {
      return (events ??= createDrizzleEventsRepository(session));
    },
    get eventAuth() {
      return (eventAuth ??= createDrizzleEventAuthRepository(session));
    },
    get inquiries() {
      return (inquiries ??= createDrizzleInquiriesRepository(session));
    },
    get jobs() {
      return (jobs ??= createDrizzleJobsRepository(session));
    },
    get media() {
      return (media ??= createDrizzleMediaRepository(session));
    },
    get security() {
      return (security ??= createDrizzleSecurityRepository(session));
    },
    get tasks() {
      return (tasks ??= createDrizzleTasksRepository(session));
    },
    async recordAudit(
      actor,
      action,
      resource,
      before = null,
      after = null,
      ipHash = null,
    ) {
      await getDrizzle(session).insert(schema.auditLogs).values({
        actor,
        action,
        resource,
        before,
        after,
        ipHash,
      });
    },
    async enqueueJob(type, payload) {
      await getDrizzle(session).insert(schema.outboxJobs).values({
        type,
        payload,
      });
    },
  };
}

export function createUnitOfWork(db: Database): UnitOfWork {
  const root = createDrizzleScope(db);
  return {
    get administrators() {
      return root.administrators;
    },
    get audit() {
      return root.audit;
    },
    get auth() {
      return root.auth;
    },
    get content() {
      return root.content;
    },
    get dashboard() {
      return root.dashboard;
    },
    get events() {
      return root.events;
    },
    get eventAuth() {
      return root.eventAuth;
    },
    get inquiries() {
      return root.inquiries;
    },
    get jobs() {
      return root.jobs;
    },
    get media() {
      return root.media;
    },
    get security() {
      return root.security;
    },
    get tasks() {
      return root.tasks;
    },
    recordAudit: (...args) => root.recordAudit(...args),
    enqueueJob: (...args) => root.enqueueJob(...args),
    async ping() {
      if (db.ping) {
        await db.ping();
      } else {
        await db.query("SELECT 1");
      }
    },
    transaction<T>(fn: (tx: TransactionalScope) => Promise<T>): Promise<T> {
      return db.transaction((txSession) => fn(createDrizzleScope(txSession)));
    },
  };
}

export function isUnitOfWork(store: StoreInput): store is UnitOfWork {
  return (
    typeof (store as UnitOfWork).recordAudit === "function" &&
    typeof (store as UnitOfWork).enqueueJob === "function"
  );
}

export function resolveUnitOfWork(store: StoreInput): UnitOfWork {
  return isUnitOfWork(store) ? store : createUnitOfWork(store);
}
