const fs = require("fs");
const path = require("path");
const { postgresManager } = require("../config/postgres");

const MIGRATIONS_DIR = path.join(__dirname, "..", "db", "postgres", "migrations");

async function runMigrations() {
  if (!postgresManager.isConfigured()) {
    console.error("POSTGRES_URI is not set in backend/.env. Set it first and re-run.");
    process.exitCode = 1;
    return;
  }

  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith(".sql"))
    .sort();

  if (files.length === 0) {
    console.info("No SQL migrations found.");
    return;
  }

  const pool = postgresManager.getPool();
  const client = await pool.connect();

  try {
    for (const file of files) {
      const fullPath = path.join(MIGRATIONS_DIR, file);
      const sql = fs.readFileSync(fullPath, "utf8");
      console.info(`Applying migration: ${file}`);
      await client.query("BEGIN");
      await client.query(sql);
      await client.query("COMMIT");
      console.info(`Applied: ${file}`);
    }
    console.info(`All ${files.length} PostgreSQL migrations applied successfully.`);
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Migration failed:", err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await postgresManager.close();
  }
}

runMigrations();
