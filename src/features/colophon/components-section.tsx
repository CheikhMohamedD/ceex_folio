import {
  ArrowRight,
  FolderOpen,
  Globe,
  Handshake,
  KeyRound,
  Layers,
  MapPin,
  Monitor,
  Search,
  ShieldCheck,
  Smartphone,
  Tablet,
} from "lucide-react";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { Annotation } from "@/components/ui/annotation";
import { ButtonLink } from "@/components/ui/button";
import { Callout, Note } from "@/components/ui/callout";
import { DataTable } from "@/components/ui/data-table";
import { Field } from "@/components/ui/field";
import { FolderTabs } from "@/components/ui/folder-tabs";
import { KeyFacts } from "@/components/ui/key-facts";
import { Masthead } from "@/components/ui/masthead";
import { Signature } from "@/components/ui/signature";
import { OpenFolder } from "@/components/ui/open-folder";
import { Progress } from "@/components/ui/progress";
import { Quote } from "@/components/ui/quote";
import { Sheet } from "@/components/ui/sheet";
import { Stamp } from "@/components/ui/stamp";
import { Steps } from "@/components/ui/steps";
import { Timeline } from "@/components/ui/timeline";
import { cn } from "@/lib/cn";
import { formatRatio } from "@/lib/design/contrast";
import type { Category } from "@/lib/design/categories";
import { ratio } from "@/lib/design/tokens";
import { ColophonSection } from "./colophon-section";

/** Ordre de la galerie : les blocs larges occupent toute la ligne dès 1 024 px. */
const GALLERY = [
  { key: "tabs", id: "onglets", wide: true },
  { key: "stamp", id: "tampon", wide: false },
  { key: "annotation", id: "annotation", wide: false },
  { key: "button", id: "bouton", wide: false },
  { key: "field", id: "champ", wide: false },
  { key: "progress", id: "progression", wide: false },
  { key: "sheet", id: "feuille", wide: false },
  { key: "folder", id: "dossier-ouvert", wide: false },
  { key: "masthead", id: "bandeau", wide: false },
  { key: "quote", id: "citation", wide: false },
  { key: "steps", id: "etapes", wide: true },
  { key: "callout", id: "encadre", wide: true },
  { key: "facts", id: "faits-cles", wide: false },
  { key: "timeline", id: "frise", wide: false },
  { key: "table", id: "tableau", wide: true },
] as const;

type GalleryKey = (typeof GALLERY)[number]["key"];

/** Les six projets des maquettes, rangés par catégorie. */
const PROJECTS: Array<{
  key: "seetkofii" | "ttc" | "jambar" | "safar" | "fintech" | "atelier";
  category: Category;
}> = [
  { key: "seetkofii", category: "web" },
  { key: "ttc", category: "web" },
  { key: "jambar", category: "mobile" },
  { key: "safar", category: "design" },
  { key: "fintech", category: "mobile" },
  { key: "atelier", category: "web" },
];

function Specimen({
  id,
  number,
  name,
  role,
  wide,
  children,
}: {
  id: string;
  number: string;
  name: string;
  role: string;
  wide: boolean;
  children: ReactNode;
}) {
  return (
    <li
      id={id}
      className={cn(
        "flex min-w-0 flex-col gap-5 border-t border-dotted border-ink-soft pt-6",
        wide && "lg:col-span-2",
      )}
    >
      <div className="flex flex-col gap-1.5">
        <p className="meta text-ink-soft">{number}</p>
        <h3 className="font-display text-card">{name}</h3>
        <p className="max-w-[60ch] text-[0.9375rem] leading-normal text-ink-soft">{role}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </li>
  );
}

export async function ComponentsSection() {
  const t = await getTranslations("colophon.components");
  const tc = await getTranslations("categories");
  const tp = await getTranslations("phases");

  const projectNames = (category?: Category) => (
    <ul className="flex flex-wrap gap-x-6 gap-y-2">
      {PROJECTS.filter((project) => !category || project.category === category).map((project) => (
        <li key={project.key} className={cn(`cat-${project.category}`, "flex items-center gap-2")}>
          <span aria-hidden className="size-2 rounded-full bg-(--cat)" />
          {t(`demo.projects.${project.key}.title`)}
        </li>
      ))}
    </ul>
  );

  const tabCounts = { all: 6, web: 3, mobile: 2, design: 1 } as const;

  const specimens: Record<GalleryKey, ReactNode> = {
    tabs: (
      <FolderTabs
        label={t("demo.tabs.label")}
        tabs={[
          { id: "all", label: t("demo.tabs.all"), count: tabCounts.all },
          { id: "web", label: tc("web"), count: tabCounts.web, category: "web" },
          { id: "mobile", label: tc("mobile"), count: tabCounts.mobile, category: "mobile" },
          { id: "design", label: tc("design"), count: tabCounts.design, category: "design" },
        ]}
        panels={{
          all: projectNames(),
          web: projectNames("web"),
          mobile: projectNames("mobile"),
          design: projectNames("design"),
        }}
      />
    ),

    stamp: (
      <div className="flex flex-wrap items-center gap-x-6 gap-y-5 py-2">
        <Stamp>{t("demo.stamps.featured")}</Stamp>
        <Stamp tone="ink" tilt={3}>
          {t("demo.stamps.caseStudy")}
        </Stamp>
        <Stamp tone="success" double tilt={-2}>
          {t("demo.stamps.available")}
        </Stamp>
        <Stamp tone="error" tilt={2}>
          {t("demo.stamps.failed")}
        </Stamp>
        <span className="cat-web">
          <Stamp tone="category" tilt={-3}>
            {tc("web")}
          </Stamp>
        </span>
      </div>
    ),

    annotation: (
      <div className="py-2">
        <Annotation arrow="down-right">{t("demo.annotation")}</Annotation>
      </div>
    ),

    button: (
      <div className="flex flex-wrap items-center gap-4 pb-2">
        <ButtonLink href="/contact">
          {t("demo.buttons.primary")}
          <ArrowRight size={20} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
        </ButtonLink>
        <ButtonLink href="/projets" variant="secondary">
          {t("demo.buttons.secondary")}
        </ButtonLink>
      </div>
    ),

    field: (
      <div className="flex flex-col gap-5">
        <Field
          label={t("demo.fields.contact")}
          hint={t("demo.fields.contactHint")}
          name="contact"
          type="text"
          autoComplete="email"
        />
        <Field
          multiline
          label={t("demo.fields.message")}
          error={t("demo.fields.messageError")}
          name="message"
          rows={3}
        />
      </div>
    ),

    progress: (
      <div className="flex flex-col gap-3">
        <Progress current={3} label={t("demo.progress.label")} />
        <p className="font-display text-card">{t("demo.progress.question")}</p>
      </div>
    ),

    sheet: (
      <Sheet className="flex flex-col gap-2 p-5 sm:p-6">
        <p className="meta text-ink-soft">{t("demo.sheet.label")}</p>
        <p>{t("demo.sheet.text")}</p>
      </Sheet>
    ),

    folder: (
      <OpenFolder label={tc("web")} icon={Globe} category="web" className="sm:p-6 lg:p-6">
        <p className="meta text-ink-soft">{t("demo.folder.meta")}</p>
        <p className="mt-2 font-display text-card">{t("demo.folder.title")}</p>
        <p className="mt-2 text-[0.9375rem] leading-normal text-ink-soft">
          {t("demo.projects.seetkofii.summary")}
        </p>
      </OpenFolder>
    ),

    masthead: (
      <Sheet className="flex flex-col gap-6 p-5 sm:p-6">
        <Masthead start={t("demo.masthead.start")} end={t("demo.masthead.end")} />
        <p className="font-display text-card">{t("demo.projects.seetkofii.title")}</p>
        <Signature
          icon={FolderOpen}
          category="web"
          title={t("demo.masthead.signature")}
          detail={t("demo.masthead.detail")}
        />
      </Sheet>
    ),

    quote: (
      <Quote category="web" source={t("demo.quote.source")}>
        {t("demo.quote.text")}
      </Quote>
    ),

    steps: (
      <Steps
        label={t("demo.steps.label")}
        current={1}
        orientation="responsive"
        steps={[
          { label: t("demo.steps.send"), description: t("demo.steps.sendText") },
          { label: t("demo.steps.answer"), description: t("demo.steps.answerText") },
          { label: t("demo.steps.talk"), description: t("demo.steps.talkText") },
        ]}
      />
    ),

    callout: (
      <div className="grid gap-x-6 gap-y-4 md:grid-cols-2">
        <Callout
          label={t("demo.callout.why")}
          category="web"
          className="md:col-span-2"
          items={[
            { icon: ShieldCheck, text: t("demo.callout.trust") },
            { icon: Search, text: t("demo.callout.short") },
            { icon: Handshake, text: t("demo.callout.handover") },
          ]}
        />
        <Callout label={t("demo.callout.outline")}>{t("demo.callout.outlineText")}</Callout>
        <Callout label={t("demo.callout.wash")} variant="wash" category="web">
          {t("demo.callout.washText", {
            ratio: formatRatio(
              Math.min(ratio("ink", "wash-web", "light"), ratio("ink", "wash-web", "dark")),
            ),
          })}
        </Callout>
        <Callout label={t("demo.callout.solid")} variant="solid" category="web">
          {t("demo.callout.solidText")}
        </Callout>
        <Note
          label={t("demo.callout.noteLabel")}
          href="/colophon#mesures"
          linkLabel={t("demo.callout.noteLink")}
          className="mt-7"
        >
          {t("demo.callout.noteText")}
        </Note>
      </div>
    ),

    facts: (
      <KeyFacts
        category="web"
        facts={[
          { icon: MapPin, value: t("demo.facts.place"), label: t("demo.facts.placeLabel") },
          { icon: KeyRound, value: t("demo.facts.secret"), label: t("demo.facts.secretLabel") },
          { icon: Layers, value: t("demo.facts.stack"), label: t("demo.facts.stackLabel") },
        ]}
      />
    ),

    timeline: (
      <Timeline
        label={t("demo.timeline.label")}
        entries={[
          {
            date: t("demo.timeline.started"),
            dateTime: "2026-10-16",
            title: tp("p1.title"),
            text: tp("p1.scope"),
          },
          {
            date: t("demo.timeline.public"),
            dateTime: "2026-10-17",
            title: tp("p2.title"),
            text: tp("p2.scope"),
          },
          {
            date: t("demo.timeline.public"),
            dateTime: "2026-10-17",
            title: tp("p3.title"),
            text: tp("p3.scope"),
          },
          {
            date: t("demo.timeline.public"),
            dateTime: "2026-10-17",
            title: tp("p4.title"),
            text: tp("p4.scope"),
          },
          {
            date: t("demo.timeline.public"),
            dateTime: "2026-10-17",
            title: tp("p5.title"),
            text: tp("p5.scope"),
          },
          {
            date: t("demo.timeline.game"),
            dateTime: "2026-12-24",
            title: tp("p6.title"),
            text: tp("p6.scope"),
          },
        ]}
      />
    ),

    table: (
      <DataTable
        caption={t("demo.table.caption")}
        columns={[
          { key: "width", header: t("demo.table.width") },
          { key: "columns", header: t("demo.table.columns"), emphasis: true },
          { key: "gutter", header: t("demo.table.gutter") },
          { key: "margin", header: t("demo.table.margin") },
        ]}
        rows={[
          {
            id: "phone",
            icon: Smartphone,
            cells: { width: t("demo.table.phone"), columns: "4", gutter: "16 px", margin: "16 px" },
          },
          {
            id: "tablet",
            icon: Tablet,
            cells: {
              width: t("demo.table.tablet"),
              columns: "8",
              gutter: "24 px",
              margin: "24 px",
            },
          },
          {
            id: "desktop",
            icon: Monitor,
            cells: {
              width: t("demo.table.desktop"),
              columns: "12",
              gutter: "24 px",
              margin: "80 px",
            },
          },
        ]}
      />
    ),
  };

  return (
    <ColophonSection id="composants" number="05" title={t("title")} intro={<p>{t("intro")}</p>}>
      <nav aria-label={t("index")}>
        <ol className="grid grid-cols-1 gap-x-6 min-[400px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {GALLERY.map((item, index) => (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                className="inline-flex min-h-11 items-center gap-2.5 decoration-[1.5px] underline-offset-4 hover:underline"
              >
                <span className="font-mono text-xs font-medium text-stamp-strong">
                  {String(index + 1).padStart(2, "0")}
                </span>
                {t(`items.${item.key}.name`)}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <ol className="grid gap-x-10 gap-y-12 lg:grid-cols-2">
        {GALLERY.map((item, index) => (
          <Specimen
            key={item.id}
            id={item.id}
            number={`05.${String(index + 1).padStart(2, "0")}`}
            name={t(`items.${item.key}.name`)}
            role={t(`items.${item.key}.role`)}
            wide={item.wide}
          >
            {specimens[item.key]}
          </Specimen>
        ))}
      </ol>
    </ColophonSection>
  );
}
