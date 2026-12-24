import type { Brief, BriefBlock } from "@/lib/pdf/brief";
import type { ArenaCopy } from "./copy";
import { answered, JOURNEY, type Answers, type Draft } from "./journey";

/** Ce que chaque question affiche une fois répondue, dans la langue du visiteur. */
export function readable(copy: ArenaCopy, answers: Answers): Record<string, string> {
  const pick = (list: ReadonlyArray<{ value: string; label: string }>, value: string) =>
    list.find((item) => item.value === value)?.label ?? "";
  return {
    type: pick(copy.types, answers.projectType),
    goal: answers.goal,
    audience: answers.audience,
    context: answers.context,
    constraints: answers.constraints,
    budget: pick(copy.budgets, answers.budgetRange),
    deadline: pick(copy.deadlines, answers.deadline),
    success: answers.successCriterion,
    contact: [answers.name, answers.email, answers.whatsapp].filter(Boolean).join(", "),
  };
}

const shorts = (copy: ArenaCopy) =>
  Object.fromEntries(copy.steps.map((step) => [step.id, step.short])) as Record<string, string>;

/** Les points restés flous : sans réponse, ou trop vagues. */
export function unclear(copy: ArenaCopy, { answers, vague }: Draft): string[] {
  const names = shorts(copy);
  return JOURNEY.filter(({ id }) => !answered(id, answers) || vague.includes(id)).map(({ id }) =>
    (names[id] ?? "").toLowerCase(),
  );
}

/** Le message prêt à partir par WhatsApp ou par email. */
export function toMessage(copy: ArenaCopy, draft: Draft): string {
  const values = readable(copy, draft.answers);
  const lines = copy.steps
    .filter((step) => values[step.id])
    .map((step) => `${step.short} : ${values[step.id]}`);
  const list = unclear(copy, draft).join(", ");
  return [
    copy.message.hello,
    "",
    ...lines,
    ...(list ? ["", copy.message.refine.replace("{list}", list)] : []),
    "",
    copy.message.signed,
  ].join("\n");
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Le brief A4 : à gauche le projet, à droite le cadre. */
export function toBrief(copy: ArenaCopy, draft: Draft, now = new Date()): Brief {
  const { answers } = draft;
  const names = shorts(copy);
  const values = readable(copy, answers);
  const name = answers.name.trim();
  const vowel = /^[aeiouyàâéèêëîïôûœh]/i.test(name);
  const title = name
    ? (vowel ? copy.brief.titleVowel : copy.brief.titleName).replace("{name}", name)
    : copy.brief.title;

  const block = (id: string): BriefBlock => ({ label: names[id] ?? "", value: values[id] ?? "" });
  const main = ["goal", "audience", "context"].filter((id) => values[id]).map(block);
  // Des contraintes longues ne tiennent pas dans le cadre : elles passent à gauche.
  const long = (values.constraints ?? "").length > 130;
  if (long) main.push(block("constraints"));
  if (values.success) {
    main.push({ label: copy.brief.success, value: values.success, strong: true });
  }
  const missing = ["goal", "audience", "context", "success"].filter((id) => !values[id]);
  if (missing.length > 0) {
    const list = missing.map((id) => (names[id] ?? "").toLowerCase()).join(", ");
    main.push({ label: copy.brief.refine, value: `${capital(list)}.` });
  }

  const frame = ["budget", "deadline", ...(long ? [] : ["constraints"])].map((id) => ({
    label: names[id] ?? "",
    value: values[id] || copy.brief.empty,
    strong: id !== "constraints" || !values[id],
  }));

  return {
    title,
    continued: copy.brief.suite.replace("{title}", title),
    type: values.type || copy.brief.untitled,
    date: new Intl.DateTimeFormat(copy.locale, { dateStyle: "long" }).format(now),
    blocks: main,
    frame: { title: copy.brief.frame, items: frame },
    steps: copy.brief.steps,
    author: copy.brief.author,
    role: copy.brief.role,
    subject: copy.brief.subject,
    locale: copy.locale,
  };
}
