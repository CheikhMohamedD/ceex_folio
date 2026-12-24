"use client";

import { clsx } from "clsx";
import { FileText, MessageCircle, Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  startTransition,
  useActionState,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { useDrawing } from "@/components/game/sea";
import { explorer, sprite } from "@/components/game/sprite";
import { sendGuidedRequest, type ContactState } from "@/features/contact/actions";
import {
  ENHANCED,
  GUIDED_FIELDS,
  LIMITS,
  PROJECT_TYPES,
  type FieldErrors,
  type GuidedField,
  type GuidedStepId,
} from "@/features/contact/fields";
import { FormAlert, Honeypot } from "@/features/contact/form-parts";
import { Turnstile } from "@/features/contact/turnstile";
import { missingCharacters, precisionOf } from "@/lib/contact/precision";
import { wave } from "@/lib/game/circuits";
import { setCommands } from "@/lib/game/commands";
import { coarsePointer, isPhone } from "@/lib/game/environment";
import { VISITOR_NAME_KEY } from "@/lib/game/loader";
import { loadMotion, motion } from "@/lib/game/motion";
import { sky } from "@/lib/game/sky";
import { FIGHT_SOUNDS, play, preload } from "@/lib/game/sound";
import { read, write } from "@/lib/game/storage";
import { typeOut } from "@/lib/game/typewriter";
import { briefFileName, previewBrief, saveBrief } from "@/lib/pdf/brief";
import { SITE } from "@/lib/site";
import type { ArenaCopy } from "./copy";
import {
  answered,
  DRAFT_KEY,
  EMPTY,
  firstOpen,
  fogLeft,
  JOURNEY,
  OUTFIT_OF,
  parseDraft,
  RECAP,
  type Answers,
  type Draft,
} from "./journey";
import { createStage, stageParts, victoryPortrait, type Stage } from "./stage";
import { readable, toBrief, toMessage, unclear } from "./to-brief";

const IDLE: ContactState<GuidedField> = { status: "idle" };
const TEXT_FIELD: Partial<Record<GuidedStepId, GuidedField>> = {
  goal: "goal",
  audience: "audience",
  context: "context",
  constraints: "constraints",
  success: "successCriterion",
};

type ArenaProps = { copy: ArenaCopy; exitHref: string; homeHref: string };

const isType = (value: string | null): value is (typeof PROJECT_TYPES)[number] =>
  (PROJECT_TYPES as readonly string[]).includes(value ?? "");

/**
 * Le parcours guidé, joué comme un duel contre le flou. Neuf questions : le type de projet
 * habille Cheikh, une réponse précise frappe fort, une réponse vague est bloquée et le flou
 * riposte. « Continuer quand même » reste possible : on ne perd jamais un client. Le
 * récapitulatif envoie une vraie demande (Server Action), et le brief se garde en PDF.
 */
export function Arena({ copy, exitHref, homeHref }: ArenaProps) {
  const router = useRouter();
  const [state, action, pending] = useActionState(sendGuidedRequest, IDLE);
  const [draft, setDraft] = useState<Draft>({ answers: EMPTY, vague: [] });
  const [step, setStep] = useState(0);
  const [value, setValue] = useState("");
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  /** Le flou riposte : on peut déjà reprendre sa phrase, la frappe compte tout de suite. */
  const [countered, setCountered] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [taunt, setTaunt] = useState("");
  const [warning, setWarning] = useState("");
  const [errors, setErrors] = useState<FieldErrors<GuidedField>>({});
  const [fog, setFog] = useState(100);
  const [clarity, setClarity] = useState(100);
  const [mist, setMist] = useState(false);
  const [loot, setLoot] = useState(false);
  const [reader, setReader] = useState<string | null>(null);
  const [sure, setSure] = useState(false);
  const [pdf, setPdf] = useState<"idle" | "busy" | "saved" | "failed">("idle");
  const [copied, setCopied] = useState<"idle" | "yes" | "no">("idle");

  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const ground = useRef<HTMLCanvasElement>(null);
  const bubble = useRef<HTMLSpanElement>(null);
  const lootCanvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage | null>(null);
  const shown = useRef(false);
  /** Un coup demandé pendant la riposte : il part dès que Cheikh se relève. */
  const queued = useRef(false);

  const { answers } = draft;
  const rules = JOURNEY[step];
  const question = copy.steps[step];
  const recap = step === RECAP;
  const sent = state.status === "sent";
  const refused = state.status === "error" ? state : null;
  const chosenType = isType(answers.projectType) ? answers.projectType : null;
  const outfit = chosenType ? OUTFIT_OF[chosenType] : "";

  const draw = useCallback(() => {
    const scene = ground.current?.parentElement;
    if (!ground.current || !scene?.clientWidth) return;
    wave(ground.current, scene.clientWidth, Math.round(scene.clientHeight * 0.36), {
      ...sky().sea,
      seed: 23,
      y: 26,
      amp: 14,
      step: 260,
      traces: isPhone() ? 3 : 6,
      gap: 13,
    });
  }, []);
  useDrawing(draw);

  const show = useCallback((target: number, from: Answers) => {
    const next = JOURNEY[target];
    const field = next ? TEXT_FIELD[next.id] : undefined;
    setStep(target);
    setValue(field ? from[field] : "");
    setAttempts(0);
    setTaunt("");
    setWarning("");
    setErrors({});
    stage.current?.pose(field || next?.id === "contact" ? "listen" : "guard");
  }, []);

  /** Le récapitulatif : le flou tombe, le brief apparaît comme une récompense. */
  const conclude = useCallback(
    async (current: Draft, quick: boolean) => {
      setEditing(false);
      show(RECAP, current.answers);
      setLoot(false);
      const done = await stage.current?.lift(quick);
      if (done === false || !lootCanvas.current) return;
      const type = isType(current.answers.projectType) ? current.answers.projectType : null;
      await previewBrief(
        lootCanvas.current,
        toBrief(copy, current),
        victoryPortrait(type ? OUTFIT_OF[type] : ""),
        3,
      );
      setLoot(true);
      play("page");
    },
    [copy, show],
  );

  // Ouverture : un vrai dialogue modal par-dessus la page, le brouillon de l'appareil, puis
  // l'entrée en scène. Refermé quand la page est quittée (elle reste en mémoire, cachée).
  useLayoutEffect(() => {
    const box = dialog.current;
    if (!box) return;
    box.close();
    box.showModal();
    const query = new URLSearchParams(window.location.search).get("projet");
    const saved = parseDraft(read(DRAFT_KEY, null));
    if (isType(query) && !saved.answers.projectType) saved.answers.projectType = query;
    if (!saved.answers.name) saved.answers.name = read(VISITOR_NAME_KEY, "");
    const type = isType(saved.answers.projectType) ? saved.answers.projectType : null;
    const performer = createStage(stageParts(box), {
      vague: copy.tooVague,
      foggy: copy.foggy,
      critical: copy.critical,
      explorer: copy.explorer,
    });
    stage.current = performer;
    void preload([...FIGHT_SOUNDS]);
    void loadMotion().then(() => {
      if (stage.current === performer) performer.enter(type ? OUTFIT_OF[type] : "");
    });
    /* eslint-disable react-hooks/set-state-in-effect */
    setDraft(saved);
    setFog(fogLeft(saved));
    setClarity(100);
    setBusy(false);
    setCountered(false);
    setEditing(false);
    const target = firstOpen(saved.answers);
    if (target === RECAP) void conclude(saved, true);
    else show(target, saved.answers);
    /* eslint-enable react-hooks/set-state-in-effect */
    shown.current = true;
    return () => {
      shown.current = false;
      performer.leave();
      stage.current = null;
      setCommands(null);
      box.close();
    };
  }, [conclude, copy, show]);

  useEffect(() => {
    if (shown.current && !sent) write(DRAFT_KEY, draft);
  }, [draft, sent]);

  // Une demande partie : le brouillon n'a plus lieu d'être.
  useEffect(() => {
    if (sent) {
      write(DRAFT_KEY, null);
      play("victoire");
    }
  }, [sent]);

  // Le flou s'impatiente tant qu'on ne répond pas.
  useEffect(() => {
    stage.current?.impatience(!busy && !recap);
  }, [busy, recap, step, value]);

  useEffect(() => {
    if (busy || !queued.current) return;
    queued.current = false;
    panel.current?.closest("form")?.requestSubmit();
  }, [busy]);

  // Le curseur va à la réponse ; au doigt, au panneau, pour ne pas ouvrir le clavier.
  useEffect(() => {
    if (sent || (busy && !countered)) return;
    const target = coarsePointer()
      ? panel.current
      : (panel.current?.querySelector<HTMLElement>("[data-first]") ?? panel.current);
    target?.focus({ preventScroll: true });
  }, [step, busy, countered, sent]);

  useEffect(() => {
    if (!taunt || !bubble.current) return;
    const finish = typeOut(bubble.current, taunt, { pitch: 0.55 });
    motion()?.fromTo(
      bubble.current.parentElement,
      { scale: 0.7, opacity: 0 },
      { scale: 1, opacity: 1, duration: 0.2, ease: "back.out(2)" },
    );
    return finish;
  }, [taunt]);

  // Les commandes du clavier suivent la question.
  useEffect(() => {
    const k = copy.commands;
    const leave = { keys: [k.escape], label: k.leave };
    if (recap) return setCommands([{ keys: [k.enter], label: k.send }, leave]);
    const count =
      rules?.id === "type"
        ? copy.types.length
        : rules?.id === "budget"
          ? copy.budgets.length
          : rules?.id === "deadline"
            ? copy.deadlines.length
            : 0;
    setCommands(
      count
        ? [{ keys: ["1", "…", String(count)], label: k.choose }, leave]
        : [
            { keys: [k.enter], label: k.strike },
            { keys: [k.shift, k.enter], label: k.newLine },
            leave,
          ],
    );
  }, [copy, recap, rules]);

  // Clavier du téléphone : l'arène se réduit à la zone visible, « Frapper » reste au pouce.
  useEffect(() => {
    const view = window.visualViewport;
    const box = dialog.current;
    if (!view || !box) return;
    const adapt = () => {
      const typing = isPhone() && view.height < window.innerHeight * 0.78;
      dialog.current?.querySelector(".ar")?.classList.toggle("clavier", typing);
      box.style.height = typing ? `${view.height - 16}px` : "";
      box.style.marginTop = typing ? `${view.offsetTop + 8}px` : "";
      draw();
    };
    view.addEventListener("resize", adapt);
    return () => view.removeEventListener("resize", adapt);
  }, [draw]);

  // Le serveur a refusé un champ : retour à sa question, signalée.
  useEffect(() => {
    if (!refused || Object.keys(refused.fieldErrors).length === 0) return;
    const target = JOURNEY.findIndex(({ id }) =>
      id === "contact"
        ? refused.fieldErrors.name || refused.fieldErrors.email || refused.fieldErrors.whatsapp
        : refused.fieldErrors[TEXT_FIELD[id] ?? "projectType"],
    );
    if (target < 0) return;
    stage.current?.returnFog();
    /* eslint-disable react-hooks/set-state-in-effect */
    show(target, refused.values);
    setEditing(true);
    setErrors(refused.fieldErrors);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [refused, show]);

  const leave = () => {
    play("retour");
    router.push(exitHref);
  };

  /** Le coup porte : la réponse est gardée, le flou recule, puis la question suivante. */
  async function land(id: GuidedStepId, change: Partial<Answers>, precision: 0 | 1 | 2) {
    const performer = stage.current;
    const fresh = !answered(id, answers) || draft.vague.includes(id);
    const next: Draft = {
      answers: { ...answers, ...change },
      vague:
        precision === 0
          ? [...new Set([...draft.vague, id])]
          : draft.vague.filter((other) => other !== id),
    };
    setBusy(true);
    setTaunt("");
    setDraft(next);
    if (precision > 0) setClarity((level) => Math.min(100, level + 12 * precision));

    const type = isType(next.answers.projectType) ? next.answers.projectType : null;
    if (id === "type") {
      play("valide");
      const chosen = copy.types.find((item) => item.value === type);
      const name = chosen?.outfit ? chosen.craft : "";
      if ((await performer?.transform(type ? OUTFIT_OF[type] : "", name)) === false) return;
    }
    const goal = fogLeft(next);
    if (fresh && performer) {
      const total = (100 / JOURNEY.length) * (precision ? 1 : 0.5);
      const finished = await performer.strike(rules?.strike ?? "combo", {
        label: `−${Math.round(total)} %`,
        critical: precision === 2,
        move: copy.types.find((item) => item.value === type)?.move ?? "",
        lift: (share) => setFog((level) => Math.max(goal, level - total * share)),
      });
      if (!finished) return;
    }
    setFog(goal);
    setBusy(false);
    if (editing) return void conclude(next, false);
    // La question suivante, même déjà répondue ; après la dernière, le récapitulatif.
    if (step + 1 >= RECAP) return void conclude(next, false);
    play("question", { volume: 0.7 });
    show(step + 1, next.answers);
  }

  /** Trop vague : le flou bloque, riposte, et demande une précision. */
  async function blocked(line: string) {
    setBusy(true);
    setCountered(true);
    setTaunt("");
    const finished = await stage.current?.counter(() => {
      setClarity((level) => Math.max(12, level - 24));
      setFog((level) => Math.min(100, level + 4));
      setMist(true);
      window.setTimeout(() => setMist(false), 900);
    });
    if (finished === false) return;
    setTaunt(line);
    setAttempts((count) => count + 1);
    setBusy(false);
    setCountered(false);
  }

  function answerText(force = false) {
    const field = rules ? TEXT_FIELD[rules.id] : undefined;
    if (!rules || !field || !question) return;
    if (busy) {
      queued.current = countered;
      return;
    }
    const text = value.trim();
    if (!text) {
      play("erreur");
      setWarning(rules.optional ? copy.emptyOptional : copy.emptyAnswer);
      return;
    }
    const precision = precisionOf(text, rules.least ?? 0);
    if (precision === 0 && !force) {
      const line = question.taunts[Math.min(attempts, question.taunts.length - 1)] ?? "";
      return void blocked(line);
    }
    void land(rules.id, { [field]: text }, precision);
  }

  async function answerContact(form: HTMLFormElement) {
    if (!question) return;
    if (busy) {
      queued.current = countered;
      return;
    }
    const data = new FormData(form);
    const text = (name: string) => String(data.get(name) ?? "").trim();
    const contact = { name: text("name"), email: text("email"), whatsapp: text("whatsapp") };
    const { fieldErrors, guidedRequestSchema } = await import("@/features/contact/schema");
    const parsed = guidedRequestSchema.safeParse({ ...answers, ...contact });
    const all = parsed.success ? {} : fieldErrors<GuidedField>(parsed.error);
    const own: FieldErrors<GuidedField> = {};
    for (const field of ["name", "email", "whatsapp"] as const) {
      if (all[field]) own[field] = all[field];
    }
    setErrors(own);
    if (Object.keys(own).length > 0) {
      setDraft((current) => ({ ...current, answers: { ...current.answers, ...contact } }));
      await blocked(question.taunts[own.name ? 0 : 1] ?? "");
      return;
    }
    write(VISITOR_NAME_KEY, contact.name.slice(0, 40));
    void land("contact", contact, 1);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (recap) {
      const data = new FormData(form);
      startTransition(() => action(data));
    } else if (rules?.id === "contact") void answerContact(form);
    else answerText();
  }

  function onKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    const target = event.target as HTMLElement;
    if (target.matches("textarea")) {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        answerText();
      }
      return;
    }
    if (target.matches("input") || busy || event.metaKey || event.ctrlKey || event.altKey) return;
    if (/^[1-9]$/.test(event.key)) {
      panel.current?.querySelectorAll<HTMLElement>("[data-choice]")[Number(event.key) - 1]?.click();
    }
  }

  function back() {
    play("retour");
    if (editing) void conclude(draft, true);
    else show(Math.max(0, step - 1), answers);
  }

  function edit(index: number) {
    stage.current?.returnFog();
    setLoot(false);
    setEditing(true);
    show(index, answers);
  }

  function restart() {
    if (!sure) {
      setSure(true);
      play("erreur");
      window.setTimeout(() => setSure(false), 3000);
      return;
    }
    const blank: Draft = { answers: EMPTY, vague: [] };
    setSure(false);
    setLoot(false);
    setDraft(blank);
    setFog(100);
    setClarity(100);
    stage.current?.enter("");
    show(0, EMPTY);
  }

  /** Une amorce : elle s'ajoute au texte, le curseur se pose là où il faut compléter. */
  function start(text: string) {
    const area = panel.current?.querySelector<HTMLTextAreaElement>("textarea");
    const current = value.trim();
    const joint = !current ? "" : /[.!?…,:]$/.test(current) ? " " : ". ";
    const next = `${current}${joint}${text} `;
    setValue(next);
    setWarning("");
    window.requestAnimationFrame(() => {
      if (!area) return;
      area.focus();
      const gap = next.indexOf("…");
      if (gap >= 0) area.setSelectionRange(gap, gap + 1);
      else area.setSelectionRange(next.length, next.length);
    });
  }

  async function openReader() {
    const canvas = document.createElement("canvas");
    await previewBrief(canvas, toBrief(copy, draft), victoryPortrait(outfit), 7);
    setReader(canvas.toDataURL("image/png"));
    play("ouvre");
  }

  async function save() {
    if (pdf === "busy") return;
    setPdf("busy");
    try {
      await saveBrief(
        toBrief(copy, draft),
        victoryPortrait(outfit),
        briefFileName(copy.brief.fileName, answers.name),
      );
      play("tampon");
      setPdf("saved");
    } catch {
      setPdf("failed");
      void openReader();
    }
    window.setTimeout(() => setPdf("idle"), 2600);
  }

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(toMessage(copy, draft));
      setCopied("yes");
    } catch {
      setCopied("no");
    }
    window.setTimeout(() => setCopied("idle"), 1600);
  }

  const values = readable(copy, answers);
  const open = unclear(copy, draft);
  const precision = rules?.least && value.trim() ? precisionOf(value, rules.least) : (-1 as const);
  const missing = rules?.least ? missingCharacters(value, rules.least) : 0;
  const gauge = () => {
    if (warning) return warning;
    if (precision < 0) return copy.gauge.least[rules?.least ?? 0] ?? "";
    if (precision === 0) {
      return missing > 0 ? (copy.gauge.missing[missing] ?? "") : copy.gauge.detail;
    }
    return precision === 1 ? copy.gauge.clear : copy.gauge.precise;
  };
  const pdfLabel = {
    idle: copy.pdf,
    busy: copy.preparing,
    saved: copy.saved,
    failed: copy.retry,
  }[pdf];
  const message = toMessage(copy, draft);
  const subject = values.type
    ? copy.message.subject.replace("{type}", values.type)
    : copy.message.subjectEmpty;

  const choices =
    rules?.id === "budget" ? copy.budgets : rules?.id === "deadline" ? copy.deadlines : null;

  return (
    // Les touches 1 à 9 et Entrée sont des raccourcis : chaque choix reste un bouton.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={dialog}
      open
      className="arene"
      aria-labelledby="arene-question"
      onCancel={(event) => {
        event.preventDefault();
        if (reader) setReader(null);
        else leave();
      }}
      onKeyDown={onKeyDown}
    >
      <h1 className="sr-only">{copy.title}</h1>
      <form
        data-part="arena"
        className={clsx("ar", recap && "fini", rules?.id === "type" && "choisit")}
        style={{ "--f": (fog / 100).toFixed(3) } as React.CSSProperties}
        noValidate
        onSubmit={onSubmit}
      >
        <div className="ar-sc" data-part="scene">
          <canvas ref={ground} className="ar-sol" aria-hidden />
          <div className="ar-p lui" data-part="foe">
            <i className="om" />
            <div className="capw" data-part="foeBody">
              <span className="fl vit" data-part="fog" />
              <i className="cap-i" aria-hidden />
            </div>
            <div className="brume" aria-hidden>
              <i />
              <i />
              <i />
              <i />
            </div>
          </div>
          <div className="ar-p moi" data-part="hero">
            <i className="om" />
            <div className="ch" data-part="heroSprite" />
          </div>
          <canvas className="ar-fx" data-part="effects" aria-hidden />
          <div className="ar-nb" data-part="numbers" aria-hidden />
          <div className="ar-co" data-part="combo" aria-hidden />
          <i className="ar-ec" data-part="flash" />
          {taunt ? (
            <p className="ar-bu" role="status">
              <b>{copy.fog}</b>
              <span ref={bubble}>{taunt}</span>
            </p>
          ) : null}
        </div>

        <button
          type="button"
          className="butin"
          hidden={!loot}
          aria-label={copy.view}
          onClick={() => void openReader()}
        >
          <canvas ref={lootCanvas} />
        </button>

        <div className="ar-h">
          <div>
            <b>{copy.you}</b>
            <span
              className="pv pm"
              role="img"
              aria-label={copy.clarity.replace("{value, number}", String(Math.round(clarity)))}
              style={{ "--v": clarity } as React.CSSProperties}
            >
              <i />
              <u />
            </span>
            <span className="pas">{recap ? copy.ready : question?.progress}</span>
          </div>
          <button type="button" className="ar-x" data-sound="off" onClick={leave}>
            <kbd aria-hidden>{copy.commands.escape}</kbd>
            {copy.quit}
          </button>
          <div className="dr">
            <b>{recap ? copy.course : copy.fog}</b>
            <span
              className="pv"
              role="img"
              aria-label={copy.remaining.replace("{value, number}", String(Math.round(fog)))}
              style={{ "--v": Math.round(fog) } as React.CSSProperties}
            >
              <i />
              <u />
            </span>
          </div>
        </div>

        <div
          ref={panel}
          tabIndex={-1}
          className={clsx("ar-b", busy && !countered && "fige", mist && "embrume")}
          inert={busy && !countered}
        >
          {recap ? (
            <>
              <div className="ar-d">
                <h2 id="arene-question">
                  {sent ? copy.sentTitle : open.length > 0 ? copy.almost : copy.lifted}
                </h2>
                <p aria-live="polite">
                  {sent
                    ? copy.sentText
                    : open.length > 0
                      ? copy.toRefine.replace("{list}", open.join(", "))
                      : copy.liftedText}
                </p>
                {sent ? null : <p className="disc">{copy.privacyNote}</p>}
              </div>
              <div className="ar-a">
                <dl className="brief">
                  {copy.steps.map((item, index) => (
                    <div key={item.id}>
                      <dt>{item.short}</dt>
                      <dd title={values[item.id]}>{values[item.id] || <em>{copy.empty}</em>}</dd>
                      {sent ? null : (
                        <dd className="mod">
                          <button
                            type="button"
                            aria-label={item.editLabel}
                            onClick={() => edit(index)}
                          >
                            <Pencil aria-hidden />
                          </button>
                        </dd>
                      )}
                    </div>
                  ))}
                </dl>
                {sent ? null : (
                  <>
                    {GUIDED_FIELDS.map((field) => (
                      <input key={field} type="hidden" name={field} value={answers[field]} />
                    ))}
                    <input type="hidden" name="locale" value={copy.locale} />
                    <input type="hidden" name={ENHANCED} value="1" />
                    <Honeypot label={copy.fields.honeypot} />
                    <Turnstile active locale={copy.locale} resetKey={state} />
                    <FormAlert
                      message={refused?.formError ? copy.formErrors[refused.formError] : undefined}
                    />
                  </>
                )}
                <div className="ar-f">
                  {sent ? (
                    <a className="btn" href={homeHref}>
                      {copy.home}
                    </a>
                  ) : (
                    <>
                      <button type="button" className="btn" data-sound="off" onClick={restart}>
                        {sure ? copy.restartSure : copy.restart}
                      </button>
                      <button type="button" className="btn" onClick={() => void copyMessage()}>
                        {copied === "yes"
                          ? copy.copied
                          : copied === "no"
                            ? copy.copyRefused
                            : copy.copy}
                      </button>
                      <a
                        className="btn"
                        href={`mailto:${SITE.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`}
                      >
                        {copy.byEmail}
                      </a>
                      <a
                        className="btn"
                        target="_blank"
                        rel="noopener"
                        href={`https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(message)}`}
                      >
                        <MessageCircle aria-hidden />
                        {copy.byWhatsapp}
                      </a>
                    </>
                  )}
                  <button
                    type="button"
                    className="btn clair"
                    disabled={pdf === "busy"}
                    onClick={() => void save()}
                  >
                    <FileText aria-hidden />
                    {pdfLabel}
                  </button>
                  {sent ? null : (
                    <button type="submit" className="btn or" data-first disabled={pending}>
                      {pending ? copy.sending : copy.submit}
                    </button>
                  )}
                </div>
              </div>
            </>
          ) : rules && question ? (
            <>
              <div className="ar-d">
                <h2 id="arene-question">{question.question}</h2>
                <p id="arene-aide">{question.hint}</p>
              </div>
              <div className="ar-a">
                {rules.id === "type" ? (
                  <ul className="sel">
                    {copy.types.map((item, index) => {
                      const on = answers.projectType === item.value;
                      const first = on || (!answers.projectType && index === 0);
                      return (
                        <li key={item.value}>
                          <button
                            type="button"
                            data-choice
                            data-sound="off"
                            data-first={first ? "" : undefined}
                            className={clsx("sk", on && "ok")}
                            aria-pressed={on}
                            onClick={() => void land("type", { projectType: item.value }, 1)}
                          >
                            <span
                              className={clsx("ch", item.outfit && "tn")}
                              aria-hidden
                              style={{
                                backgroundImage: (item.outfit
                                  ? sprite(item.outfit, 0)
                                  : explorer(0)
                                ).backgroundImage,
                              }}
                            />
                            <span className="sel-t">
                              <b>{item.label}</b>
                              {item.craft}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : choices ? (
                  <ul className="ar-l">
                    {choices.map((item, index) => {
                      const field = rules.id === "budget" ? "budgetRange" : "deadline";
                      const on = answers[field] === item.value;
                      return (
                        <li key={item.value}>
                          <button
                            type="button"
                            data-choice
                            data-sound="off"
                            data-first={on || (!answers[field] && index === 0) ? "" : undefined}
                            className={clsx("sk", on && "ok")}
                            aria-pressed={on}
                            onClick={() => void land(rules.id, { [field]: item.value }, 1)}
                          >
                            <kbd aria-hidden>{index + 1}</kbd>
                            {item.label}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : rules.id === "contact" ? (
                  <div className="qui">
                    {(
                      [
                        ["name", "text", "name", undefined],
                        ["email", "email", "email", "email"],
                        ["whatsapp", "tel", "tel", "tel"],
                      ] as const
                    ).map(([name, type, complete, mode]) => {
                      const error = errors[name];
                      return (
                        <div key={name} className="champ">
                          <label htmlFor={`arene-champ-${name}`}>{copy.fields[name]}</label>
                          <input
                            id={`arene-champ-${name}`}
                            name={name}
                            type={type}
                            inputMode={mode}
                            autoComplete={complete}
                            maxLength={LIMITS[name]}
                            defaultValue={answers[name]}
                            data-first={name === "name" ? "" : undefined}
                            aria-invalid={error ? true : undefined}
                            aria-describedby={error ? `arene-${name}` : undefined}
                          />
                          {error ? (
                            <span id={`arene-${name}`} className="err" role="alert">
                              {copy.errors[error]}
                            </span>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <>
                    <div className="champ">
                      <textarea
                        value={value}
                        maxLength={LIMITS[TEXT_FIELD[rules.id] as "goal"]}
                        data-first
                        aria-labelledby="arene-question"
                        aria-describedby="arene-aide arene-jauge"
                        aria-invalid={
                          warning || (attempts > 0 && precision === 0) ? true : undefined
                        }
                        onChange={(event) => {
                          setValue(event.target.value);
                          setWarning("");
                        }}
                      />
                    </div>
                    <div
                      id="arene-jauge"
                      className="preci"
                      role="status"
                      data-n={warning ? 1 : precision + 1}
                    >
                      <i />
                      <i />
                      <i />
                      <span>{gauge()}</span>
                    </div>
                    <div className={clsx("ex", attempts > 0 && "vu")}>
                      {question.starters.map((text) => (
                        <button
                          key={text}
                          type="button"
                          aria-label={copy.example.replace("{text}", text)}
                          onClick={() => start(text)}
                        >
                          {text}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                <div className="ar-f">
                  {step > 0 || editing ? (
                    <button type="button" className="btn" data-sound="off" onClick={back}>
                      {editing ? copy.cancel : copy.back}
                    </button>
                  ) : null}
                  {rules.optional && !value.trim() && !editing ? (
                    <button
                      type="button"
                      className="btn"
                      onClick={() => {
                        if (step + 1 >= RECAP) void conclude(draft, false);
                        else show(step + 1, answers);
                      }}
                    >
                      {copy.skip}
                    </button>
                  ) : null}
                  {TEXT_FIELD[rules.id] && attempts > 0 ? (
                    <button type="button" className="btn" onClick={() => answerText(true)}>
                      {copy.force}
                    </button>
                  ) : null}
                  {TEXT_FIELD[rules.id] || rules.id === "contact" ? (
                    <button type="submit" className="btn or" data-sound="off">
                      {copy.strike}
                    </button>
                  ) : null}
                </div>
              </div>
            </>
          ) : null}
        </div>

        {reader ? (
          <div className="loupe" role="group" aria-label={copy.briefAlt}>
            <div className="loupe-t">
              <button type="button" className="btn clair" onClick={() => void save()}>
                <FileText aria-hidden />
                {copy.savePdf}
              </button>
              <button
                ref={(button) => button?.focus({ preventScroll: true })}
                type="button"
                className="btn"
                data-sound="ferme"
                onClick={() => setReader(null)}
              >
                {copy.close}
              </button>
            </div>
            <div className="loupe-c">
              {/* Une image dessinée ici, dans le navigateur : rien à optimiser. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={reader} alt={copy.briefAlt} />
            </div>
          </div>
        ) : null}
      </form>
    </dialog>
  );
}
