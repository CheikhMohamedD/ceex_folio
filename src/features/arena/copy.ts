import { getLocale, getTranslations } from "next-intl/server";
import { CRAFTS } from "@/content/crafts";
import { BUDGET_RANGES, DEADLINES, OFFERED_TYPES } from "@/features/contact/fields";
import { contactCopy } from "@/features/contact/copy";
import { SITE } from "@/lib/site";
import { JOURNEY, OUTFIT_OF } from "./journey";

/** Tous les textes du combat, calculés côté serveur et passés au composant client. */
export async function arenaCopy() {
  const t = await getTranslations("contact");
  const tc = await getTranslations("crafts.items");
  const tk = await getTranslations("commands");
  const locale = await getLocale();
  const hours = SITE.responseHours;
  const raw = (key: Parameters<typeof t.raw>[0]) => t.raw(key) as string;

  const craftOfOutfit = (outfit: string) => CRAFTS.find((craft) => craft.outfit === outfit);

  const steps = JOURNEY.map(({ id }, index) => {
    const base = {
      id,
      short: t(`guided.steps.${id}.short`),
      question: t(`guided.steps.${id}.question`),
      hint: t(`guided.steps.${id}.hint`),
      progress: t("guided.progress", { current: index + 1, total: JOURNEY.length }),
      editLabel: t("guided.editLabel", { question: t(`guided.steps.${id}.question`) }),
    };
    if (id === "type" || id === "budget" || id === "deadline") {
      return { ...base, taunts: [] as string[], starters: [] as string[] };
    }
    const taunts = [t(`guided.steps.${id}.taunt1`), t(`guided.steps.${id}.taunt2`)];
    if (id === "contact") return { ...base, taunts, starters: [] as string[] };
    return {
      ...base,
      taunts,
      starters: (["start1", "start2", "start3"] as const).map((key) =>
        t(`guided.steps.${id}.${key}`),
      ),
    };
  });

  return {
    ...(await contactCopy()),
    locale,
    steps,
    types: OFFERED_TYPES.map((value) => {
      const outfit = OUTFIT_OF[value];
      const craft = craftOfOutfit(outfit);
      return {
        value,
        outfit,
        label: t(`options.projectType.${value}`),
        craft: craft ? tc(`${craft.slug}.name`) : t("guided.together"),
        move: craft ? tc(`${craft.slug}.move`) : "",
      };
    }),
    budgets: BUDGET_RANGES.map((value) => ({ value, label: t(`options.budgetRange.${value}`) })),
    deadlines: DEADLINES.map((value) => ({ value, label: t(`options.deadline.${value}`) })),
    title: t("guided.title"),
    you: t("guided.you"),
    fog: t("guided.fog"),
    course: t("guided.course"),
    quit: t("guided.quit"),
    ready: t("guided.ready"),
    clarity: raw("guided.clarity"),
    remaining: raw("guided.remaining"),
    back: t("guided.back"),
    cancel: t("guided.cancel"),
    skip: t("guided.skip"),
    force: t("guided.force"),
    strike: t("guided.strike"),
    example: raw("guided.example"),
    explorer: t("guided.explorer"),
    tooVague: t("guided.tooVague"),
    foggy: t("guided.foggy"),
    critical: t("guided.critical"),
    gauge: {
      detail: t("guided.gauge.detail"),
      clear: t("guided.gauge.clear"),
      precise: t("guided.gauge.precise"),
      /** Les nombres se composent côté serveur : trente au plus, un par longueur. */
      least: Object.fromEntries(
        JOURNEY.flatMap(({ least }) =>
          least ? [[least, t("guided.gauge.least", { min: least })]] : [],
        ),
      ) as Record<number, string>,
      missing: Array.from({ length: 31 }, (_, count) => t("guided.gauge.missing", { count })),
    },
    emptyAnswer: t("guided.emptyAnswer"),
    emptyOptional: t("guided.emptyOptional"),
    almost: t("guided.almost"),
    lifted: t("guided.lifted"),
    toRefine: raw("guided.toRefine"),
    liftedText: t("guided.liftedText"),
    privacyNote: t("guided.privacyNote"),
    empty: t("guided.empty"),
    restart: t("guided.restart"),
    restartSure: t("guided.restartSure"),
    copy: t("guided.copy"),
    copied: t("guided.copied"),
    copyRefused: t("guided.copyRefused"),
    pdf: t("guided.pdf"),
    preparing: t("guided.preparing"),
    saved: t("guided.saved"),
    retry: t("guided.retry"),
    submit: t("guided.submit"),
    sending: t("guided.sending"),
    byWhatsapp: t("guided.byWhatsapp"),
    byEmail: t("guided.byEmail"),
    view: t("guided.view"),
    close: t("guided.close"),
    briefAlt: t("guided.briefAlt"),
    savePdf: t("guided.savePdf"),
    sentTitle: t("guided.sentTitle"),
    sentText: t("guided.sentText", { hours }),
    home: t("guided.home"),
    message: {
      hello: t("guided.message.hello"),
      refine: raw("guided.message.refine"),
      signed: t("guided.message.signed"),
      subject: raw("guided.message.subject"),
      subjectEmpty: t("guided.message.subjectEmpty"),
    },
    brief: {
      title: t("brief.title"),
      titleName: raw("brief.titleName"),
      titleVowel: raw("brief.titleVowel"),
      suite: raw("brief.suite"),
      untitled: t("brief.untitled"),
      frame: t("brief.frame"),
      success: t("brief.success"),
      refine: t("brief.refine"),
      empty: t("brief.empty"),
      author: t("brief.author"),
      role: t("brief.role"),
      subject: t("brief.subject"),
      fileName: t("brief.fileName"),
      steps: [
        { title: t("brief.step1"), detail: t("brief.step1Detail") },
        { title: t("brief.step2", { hours }), detail: t("brief.step2Detail") },
        { title: t("brief.step3"), detail: t("brief.step3Detail") },
      ],
    },
    commands: {
      enter: tk("keys.enter"),
      escape: tk("keys.escape"),
      shift: tk("keys.shift"),
      choose: tk("choose"),
      strike: tk("strike"),
      newLine: tk("newLine"),
      send: tk("send"),
      leave: tk("leave"),
    },
  };
}

export type ArenaCopy = Awaited<ReturnType<typeof arenaCopy>>;
