#!/usr/bin/env node
/**
 * Isolated multi-tier task runner for Vercel CI & Turborepo.
 * Preserves each tier's independent pnpm version/lockfile while bootstrapping
 * frozen dependencies automatically in fresh CI environments.
 */
import { cpSync, existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

function binPath(tierDir, binName) {
  const exe = process.platform === "win32" ? `${binName}.cmd` : binName;
  return path.join(tierDir, "node_modules", ".bin", exe);
}

function listMobileTests(tierDir) {
  const testsDir = path.join(tierDir, "tests");
  if (!existsSync(testsDir)) return [];
  return readdirSync(testsDir)
    .filter((file) => file.endsWith(".test.js"))
    .sort()
    .map((file) => path.join("tests", file));
}

function getSteps(tier, task, tierDir) {
  if (tier === "frontend") {
    if (task === "lint") return [[binPath(tierDir, "eslint"), ["src"]]];
    if (task === "typecheck") {
      return [[binPath(tierDir, "tsc"), ["--noEmit", "-p", "jsconfig.json"]]];
    }
    if (task === "test:run") return [[binPath(tierDir, "vitest"), ["run"]]];
    if (task === "build") return [[binPath(tierDir, "vite"), ["build"]]];
  }

  if (tier === "backend" && task === "test") {
    return [
      [process.execPath, ["--check", "server.js"]],
      [binPath(tierDir, "jest"), ["--runInBand"]],
    ];
  }

  if (tier === "mobile" && task === "verify") {
    const testFiles = listMobileTests(tierDir);
    return [
      [process.execPath, ["scripts/check-syntax.js"]],
      [process.execPath, ["--test", ...testFiles]],
    ];
  }

  return null;
}

function runCommand(command, args, cwd, env) {
  const result = spawnSync(command, args, {
    cwd,
    env,
    stdio: "inherit",
    shell: false,
  });

  if (result.error) {
    throw result.error;
  }
  if (typeof result.status === "number" && result.status !== 0) {
    process.exit(result.status);
  }
  if (result.signal) {
    console.error(`[run-tier-task] ${command} terminated by ${result.signal}`);
    process.exit(1);
  }
}

function main() {
  const [tier, task] = process.argv.slice(2);
  const rootDir = process.cwd();
  const tierDir = tier ? path.resolve(rootDir, tier) : "";
  const steps = tier && task ? getSteps(tier, task, tierDir) : null;

  if (!steps) {
    console.error(
      `Usage: node scripts/ci/run-tier-task.mjs <frontend|backend|mobile> <task> (got: ${tier || ""} ${task || ""})`,
    );
    process.exit(1);
  }

  if (!existsSync(path.join(tierDir, "package.json"))) {
    console.error(`[run-tier-task] Missing package.json in ${tierDir}`);
    process.exit(1);
  }

  const env = {
    ...process.env,
    COREPACK_ENABLE_STRICT: "0",
    pnpm_config_manage_package_manager_versions: "false",
  };

  // Fresh Vercel CI containers only install root deps; install tier deps cleanly with each tier's lockfile.
  const needsNodeModules = tier !== "mobile" && !existsSync(path.join(tierDir, "node_modules"));
  if (needsNodeModules) {
    runCommand("pnpm", ["install", "--frozen-lockfile"], tierDir, env);
  }

  for (const [cmd, args] of steps) {
    runCommand(cmd, args, tierDir, env);
  }

  // Root vercel.json expects ./dist if a project builds from root without Root Directory = frontend.
  if (tier === "frontend" && task === "build" && process.env.VERCEL === "1") {
    const srcDist = path.join(tierDir, "dist");
    const rootDist = path.join(rootDir, "dist");
    if (existsSync(srcDist)) {
      cpSync(srcDist, rootDist, { recursive: true, force: true });
    }
  }
}

main();
