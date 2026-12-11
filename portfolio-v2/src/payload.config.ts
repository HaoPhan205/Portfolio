import path from "path";
import { fileURLToPath } from "url";
import { sqliteAdapter } from "@payloadcms/db-sqlite";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import { buildConfig } from "payload";
import sharp from "sharp";
import { Media } from "./collections/Media";
import { Projects } from "./collections/Projects";
import { Users } from "./collections/Users";
import { PAYLOAD_SECRET } from "./lib/auth-config";

const dirname = path.dirname(fileURLToPath(import.meta.url));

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
   * SQLite de chay duoc ngay, khong can dich vu ngoai.
   *
   * DOI SANG POSTGRES KHI DEPLOY:
   *   npm i @payloadcms/db-postgres
   *   import { postgresAdapter } from "@payloadcms/db-postgres"
   *   db: postgresAdapter({ pool: { connectionString: process.env.DATABASE_URI } })
   * Dung connection string DA POOL cua Neon — serverless function sinh rat
   * nhieu connection va se lam can Postgres neu dung direct connection.
   */
  db: sqliteAdapter({
    client: { url: process.env.DATABASE_URI || "file:./payload.db" },
  }),

  sharp,
});
