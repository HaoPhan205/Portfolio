import path from "path";
import { fileURLToPath } from "url";
import { postgresAdapter } from "@payloadcms/db-postgres";
import { sqliteAdapter } from "@payloadcms/db-sqlite";
import { vercelBlobStorage } from "@payloadcms/storage-vercel-blob";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import { buildConfig } from "payload";
import sharp from "sharp";
import { Media } from "./collections/Media";
import { Projects } from "./collections/Projects";
import { Users } from "./collections/Users";
import { PAYLOAD_SECRET } from "./lib/auth-config";
import { seedAdmin } from "./lib/seed-admin";
import { migrations } from "./migrations";

const dirname = path.dirname(fileURLToPath(import.meta.url));

// Tich hop Neon tren Vercel tu them DATABASE_URL / POSTGRES_URL (ban da pool),
// nen nhan ca ba ten.
const DATABASE_URI =
  process.env.DATABASE_URI ||
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL ||
  "file:./payload.db";
const isPostgres = /^postgres(ql)?:\/\//.test(DATABASE_URI);

if (process.env.VERCEL && !isPostgres) {
  // SQLite tren Vercel: o dia chi doc + mat sau moi lan deploy -> dang ky xong la mat.
  throw new Error(
    "[db] Tren Vercel can Postgres. Gan Neon vao project (Storage > Neon) hoac dat DATABASE_URI=postgres://...",
  );
}

export default buildConfig({
  admin: {
    user: Users.slug,
    meta: { titleSuffix: " — Eric Phan admin" },
  },
  collections: [Projects, Media, Users],
  editor: lexicalEditor(),
  secret: PAYLOAD_SECRET,
  typescript: { outputFile: path.resolve(dirname, "payload-types.ts") },

  /**
   * Localization cua Payload: moi field co localized: true se co hai ban
   * vi/en trong admin. Day la ly do chinh chon Payload thay vi tu viet admin.
   */
  localization: {
    locales: [
      { label: "Tiếng Việt", code: "vi" },
      { label: "English", code: "en" },
    ],
    defaultLocale: "vi",
    fallback: true,
  },

  /**
   * DATABASE_URI quyet dinh adapter:
   *   file:./payload.db  -> SQLite, cho may local. Bang tu tao khi chay `next dev`.
   *   postgres://...     -> Postgres (Neon tren Vercel). Bang tao bang migration
   *                         trong src/migrations, tu chay khi server khoi dong o
   *                         production. Doi schema thi chay `npm run migrate:create`.
   * Tren Neon dung connection string DA POOL (host co "-pooler"): serverless sinh
   * rat nhieu connection.
   */
  db: isPostgres
    ? postgresAdapter({
        pool: { connectionString: DATABASE_URI },
        migrationDir: path.resolve(dirname, "migrations"),
        prodMigrations: migrations,
      })
    : sqliteAdapter({ client: { url: DATABASE_URI } }),

  /**
   * Vercel khong ghi duoc o dia -> anh upload phai len Vercel Blob. Chi bat khi
   * co BLOB_READ_WRITE_TOKEN (Vercel tu them khi gan Blob store vao project).
   * clientUploads: trinh duyet day file thang len Blob, tranh gioi han 4.5 MB
   * cua serverless function.
   */
  plugins: [
    vercelBlobStorage({
      enabled: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
      collections: { media: true },
      token: process.env.BLOB_READ_WRITE_TOKEN,
      clientUploads: true,
    }),
  ],

  onInit: seedAdmin,

  sharp,
});
