import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getPayload } from "payload";
import config from "@payload-config";
import { AuthShell } from "../login/auth-shell";
import { RegisterForm } from "./register-form";

export default async function RegisterPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("workspace");

  // Chua co tai khoan nao -> nguoi dau tien phai tao owner o /login, khong
  // dang ky thanh member cho duyet (se khong co ai duyet).
  // DB loi cung dua ve /login, noi co huong dan khoi tao.
  let totalDocs = 0;
  try {
    const payload = await getPayload({ config });
    totalDocs = (await payload.count({ collection: "users", overrideAccess: true })).totalDocs;
  } catch {
    totalDocs = 0;
  }
  if (totalDocs === 0) redirect(`/${locale}/login`);

  return (
    <AuthShell locale={locale}>
      <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--border)] px-3 py-1 text-xs text-[var(--accent)]">
        <span className="size-1.5 rounded-full bg-[var(--accent)]" />
        {t("regBadge")}
      </span>
      <h1 className="text-[32px] font-bold leading-tight tracking-[-0.03em]">{t("regTitle")}</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-[var(--mute)]">{t("regLead")}</p>
      <div className="mt-8">
        <RegisterForm />
      </div>
    </AuthShell>
  );
}
