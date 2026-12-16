/**
 * Chay lenh migration cua Payload ma khong qua `npx payload`.
 *
 * `npx payload migrate...` nap config bang tsx, va tsx nap undici hai lan ->
 * loi "TypeError: Illegal constructor". Script nay nap config bang jiti (di kem
 * Tailwind), roi goi thang adapter.
 *
 *   npm run migrate:create -- ten_migration   tao migration tu schema hien tai
 *   npm run migrate                           chay migration con thieu
 *   npm run migrate:status                    xem migration nao da chay
 *   npm run generate:importmap                cap nhat importMap cua /admin
 *
 * Migration chi danh cho Postgres: dat DATABASE_URI=postgres://... (vd. trong
 * .env.local, hoac truyen thang tren dong lenh).
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import nextEnv from "@next/env";
import { createJiti } from "jiti";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
nextEnv.loadEnvConfig(root, process.env.NODE_ENV !== "production");

const [command = "migrate:status", name] = process.argv.slice(2);
const commands = ["migrate", "migrate:create", "migrate:status", "importmap"];
if (!commands.includes(command)) {
  console.error(`Lenh khong hop le: ${command}. Dung: ${commands.join(", ")}`);
  process.exit(1);
}
if (command === "importmap") {
  // Bat plugin Vercel Blob de component upload cua no co trong importMap,
  // du may local khong co token that.
  process.env.BLOB_READ_WRITE_TOKEN ||= "vercel_blob_rw_local_importmap";
} else if (!/^postgres(ql)?:\/\//.test(process.env.DATABASE_URI || process.env.DATABASE_URL || process.env.POSTGRES_URL || "")) {
  console.error("DATABASE_URI phai la postgres://... (SQLite tu tao bang khi chay next dev).");
  process.exit(1);
}

const jiti = createJiti(import.meta.url, { alias: { "@": path.join(root, "src") } });
const config = await jiti.import(path.join(root, "src/payload.config.ts"), { default: true });
const { getPayload, generateImportMap } = await import("payload");

if (command === "importmap") {
  await generateImportMap(await config, { force: true, log: true });
  process.exit(0);
}

process.env.PAYLOAD_MIGRATING = "true";
const payload = await getPayload({
  config,
  disableDBConnect: command === "migrate:create",
  disableOnInit: true,
});

if (command === "migrate:create") {
  await payload.db.createMigration({ migrationName: name, payload, forceAcceptWarning: true });
} else {
  // Payload tu import file .ts bang Node thuan va vap loi; nap qua jiti roi dua vao.
  const { migrations } = await jiti.import(path.join(root, "src/migrations/index.ts"));
  if (command === "migrate") {
    await payload.db.migrate({ migrations });
  } else {
    let ran = [];
    try {
      const { docs } = await payload.find({ collection: "payload-migrations", limit: 0, pagination: false });
      ran = docs;
    } catch {
      // Bang payload_migrations chua co = chua chay migration nao.
    }
    for (const m of migrations) {
      const hit = ran.find((d) => d.name === m.name);
      console.log(`${hit ? `da chay (batch ${hit.batch})` : "CHUA CHAY       "}  ${m.name}`);
    }
  }
}
process.exit(0);
