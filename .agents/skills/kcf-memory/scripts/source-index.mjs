import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, readFileSync, writeFileSync } from "node:fs";
import { extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// This helper never reads local environment files or calls providers/databases.
const root = fileURLToPath(new URL("../../../../", import.meta.url));
const indexPath = fileURLToPath(
  new URL("../references/source-index.json", import.meta.url),
);
const rootFiles = new Set([
  "AGENTS.md", "README.md", "CONTRIBUTING.md", "SECURITY.md",
  ".gitignore", ".oxlintrc.json", ".env.example", "compose.yaml",
  "package.json", "package-lock.json", "tsconfig.json", "playwright.config.ts",
]);
const extensions = new Set([
  ".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs", ".json", ".jsonc",
  ".css", ".html", ".md", ".yml", ".yaml", ".sql", ".toml", ".txt",
]);
const excludedDirectory = /(^|\/)(node_modules|dist|dist-ssr|\.cache|\.wrangler|test-results|playwright-report)(\/|$)/;

function git(...args) {
  const result = spawnSync("git", args, {
    cwd: root, encoding: "utf8", windowsHide: true, maxBuffer: 16 * 1024 * 1024,
  });
  if (result.error || result.status !== 0) {
    throw new Error(`Git could not complete ${args[0]}; run in a Git checkout.`);
  }
  return result.stdout;
}

function included(path) {
  if (rootFiles.has(path)) return true;
  if (!/^(apps|packages|tests|docs|\.github)\//.test(path)) return false;
  if (excludedDirectory.test(path)) return false;
  const name = path.split("/").at(-1);
  if (name.startsWith(".env") || name.startsWith(".dev.vars") || name.endsWith(".local")) return false;
  if (/(^|[-_.])(secrets?|credentials?)([-_.]|$)/i.test(name)) return false;
  return extensions.has(extname(path));
}

function collect() {
  const paths = [...new Set(
    git("ls-files", "--cached", "--others", "--exclude-standard", "-z")
      .split("\0").filter(Boolean),
  )].filter(included).sort();
  const files = {};
  for (const path of paths) {
    const absolute = resolve(root, path);
    if (!existsSync(absolute) || !lstatSync(absolute).isFile()) continue;
    const normalized = readFileSync(absolute, "utf8").replace(/\r\n/g, "\n");
    files[path] = createHash("sha256").update(normalized).digest("hex");
  }
  return files;
}

try {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args[0] && !["--check", "--refresh"].includes(args[0]))) {
    throw new Error("Usage: node .agents/skills/kcf-memory/scripts/source-index.mjs [--check|--refresh]");
  }
  const files = collect();
  if (args[0] === "--refresh") {
    const index = {
      schemaVersion: 1,
      generatedAt: new Date().toISOString(),
      baseCommit: git("rev-parse", "HEAD").trim(),
      basis: "Working tree including non-ignored uncommitted source; not a deployment or test result",
      files,
    };
    writeFileSync(indexPath, JSON.stringify(index, null, 2) + "\n", "utf8");
    console.log(`Indexed ${Object.keys(files).length} source files. Prose must be reviewed separately.`);
  } else {
    if (!existsSync(indexPath)) throw new Error("Source index missing; review the memory then run --refresh.");
    const baseline = JSON.parse(readFileSync(indexPath, "utf8"));
    if (baseline.schemaVersion !== 1 || !baseline.files || typeof baseline.files !== "object" || Array.isArray(baseline.files)) {
      throw new Error("Unsupported source index; review the memory then run --refresh.");
    }
    const changes = [];
    for (const path of Object.keys(files)) {
      if (!(path in baseline.files)) changes.push(`added   ${path}`);
      else if (files[path] !== baseline.files[path]) changes.push(`changed ${path}`);
    }
    for (const path of Object.keys(baseline.files)) {
      if (!(path in files)) changes.push(`removed ${path}`);
    }
    if (changes.length) {
      console.log(`Memory source drift: ${changes.length} file(s). Review affected references before refreshing.`);
      console.log(changes.join("\n"));
      process.exitCode = 1;
    } else {
      console.log(`Memory source index matches ${Object.keys(files).length} files. This is not a behavioral test.`);
    }
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
