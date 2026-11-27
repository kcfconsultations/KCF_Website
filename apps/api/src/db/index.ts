import { HttpError } from "@kcf/contracts";
import { createDatabase, createRequestDatabase, getDrizzle } from "./client.js";
import {
  DatabaseUniqueViolationError,
  isUniqueViolationError,
  type Database,
  type DrizzleDb,
  type Queryable,
} from "./ports.js";
import * as schema from "./schema.js";

export {
  createDatabase,
  createRequestDatabase,
  DatabaseUniqueViolationError,
  getDrizzle,
  HttpError,
  isUniqueViolationError,
  schema,
  type Database,
  type DrizzleDb,
  type Queryable,
};
