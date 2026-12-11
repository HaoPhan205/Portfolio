import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { SiteFx } from "@/components/site-fx";
import { ProjectCard } from "@/components/project-card";
import { projects } from "@/content/projects";

export default async function WorkIndex({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <List />;
}

function List() {
  const t = useTranslations("work");

  return (
    <>
      <Header />
      <SiteFx />
      <main className="mx-auto max-w-[1280px] px-6 py-20 md:px-20">
        <h1 className="mb-14 text-[46px] font-bold tracking-[-0.03em]">{t("heading")}</h1>
        <div className="grid gap-10 md:grid-cols-2">
          {projects.map((project) => (
            <ProjectCard key={project.slug} project={project} />
          ))}
        </div>
      </main>
      <Footer />
    </>
  );
}
