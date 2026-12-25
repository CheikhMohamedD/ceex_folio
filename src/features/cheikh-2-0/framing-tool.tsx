"use client";

import { useRef, useState, useTransition, type ChangeEvent, type ReactNode } from "react";
import { Field } from "@/components/coulisses/field";
import { Icon } from "@/components/coulisses/icon";
import { Gain, type Tag } from "@/components/coulisses/parchment";
import { announce } from "@/components/coulisses/toast";
import {
  buildPrompt,
  clarity,
  clarityLevel,
  EMPTY_FRAMING,
  FRAMING_FIELDS,
  framingFileName,
  type FramingField,
  type FramingValues,
  type PromptCopy,
} from "@/lib/cheikh/framing";
import {
  EMPTY_GATE,
  GATE_QUESTIONS,
  verdictFor,
  type GateAnswer,
  type Verdict,
} from "@/lib/cheikh/gate";
import { play } from "@/lib/game/sound";
import { rethrowNavigation } from "@/lib/coulisses/navigation-error";
import { saveFramingSheet } from "./actions";
import { pdfDate, type PdfCopy } from "./pdf-copy";

export type FramingToolCopy = {
  title: string;
  steps: string;
  prompt: {
    tab: string;
    title: string;
    lead: string;
    fields: Record<FramingField, { label: string; hint: string; placeholder: string }>;
    output: string;
    /** « Clarté {score}/6 ». */
    score: string;
    clear: string;
    copy: string;
    copied: string;
    copyFallback: string;
    export: string;
    exporting: string;
    exportingShort: string;
    /** « … dossier {file} exporté. » */
    exported: string;
    exportFailed: string;
    saveFailed: string;
    incomplete: string;
  };
  promptText: PromptCopy;
  gate: {
    tab: string;
    title: string;
    lead: string;
    nameLabel: string;
    namePlaceholder: string;
    questions: readonly string[];
    yes: string;
    no: string;
    reset: string;
    verdict: string;
  };
  pdf: PdfCopy;
};

type FramingToolProps = {
  copy: FramingToolCopy;
  /** Les chapitres de Cheikh 2.0, à gauche. */
  chapters: ReactNode;
  /** Feuille de route du moment, reprise dans le dossier. */
  tasks: ReadonlyArray<{ label: string; done: boolean }>;
};

const LEVEL_TONE = { ok: "fait", mid: "dispo", bad: "tard" } as const;
const VERDICT_TONE: Record<Verdict, Tag["tone"]> = {
  NONE: "verrou",
  PARK: "dispo",
  VALIDATE: "tard",
  CUT: "tard",
  GO: "fait",
};

/**
 * Outils 1 et 2 de Cheikh 2.0 : le générateur de prompt et le sas des projets, qui
 * partent ensemble dans le dossier PDF. L'export enregistre d'abord la fiche (le
 * verdict est recalculé côté serveur), puis génère le PDF dans le navigateur.
 */
export function FramingTool({ copy, chapters, tasks }: FramingToolProps) {
  const [step, setStep] = useState<"prompt" | "gate">("prompt");
  const [values, setValues] = useState<FramingValues>(EMPTY_FRAMING);
  const [gateName, setGateName] = useState("");
  const [answers, setAnswers] = useState<GateAnswer[]>([...EMPTY_GATE]);
  const [message, setMessage] = useState("");
  const [exporting, startExport] = useTransition();
  const output = useRef<HTMLPreElement>(null);

  const score = clarity(values);
  const complete = score === FRAMING_FIELDS.length;
  const prompt = buildPrompt(values, copy.promptText);
  const verdict = verdictFor(answers);
  const name = gateName.trim();

  const update =
    (field: FramingField) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setValues((current) => ({ ...current, [field]: event.target.value }));

  function answer(question: number, value: boolean) {
    setAnswers((current) =>
      current.map((previous, index) => (index === question ? value : previous)),
    );
  }

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(prompt);
      announce(copy.prompt.copied);
      setMessage("");
    } catch {
      const node = output.current;
      const selection = window.getSelection();
      if (node && selection) {
        const range = document.createRange();
        range.selectNodeContents(node);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      setMessage(copy.prompt.copyFallback);
    }
  }

  function exportSheet() {
    if (!complete) return;
    startExport(async () => {
      setMessage(copy.prompt.exporting);
      const saved = await saveFramingSheet({
        ...values,
        gateName: name,
        gateAnswers: answers,
      }).catch((error: unknown) => {
        rethrowNavigation(error);
        return { ok: false as const };
      });
      if (!saved.ok) {
        play("erreur");
        setMessage(copy.prompt.saveFailed);
        return;
      }
      try {
        const now = new Date();
        const file = framingFileName(values.goal, now);
        const { downloadFramingPdf } = await import("@/lib/pdf/framing");
        await downloadFramingPdf(
          {
            values,
            gateName: name || null,
            answers,
            verdict,
            prompt,
            date: pdfDate(now),
            tasks,
            copy: copy.pdf,
          },
          file,
        );
        play("acquis");
        setMessage(copy.prompt.exported.replace("{file}", file));
      } catch {
        setMessage(copy.prompt.exportFailed);
      }
    });
  }

  const level = clarityLevel(score);
  const result = copy.pdf.verdicts[verdict];

  return (
    <main className="ecran jr outil" id="contenu">
      <div className="jr-haut">
        <h1>{copy.title}</h1>
        <div className="onglets" role="group" aria-label={copy.steps}>
          {(["prompt", "gate"] as const).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={step === key}
              onClick={() => setStep(key)}
            >
              {copy[key].tab}
            </button>
          ))}
        </div>
      </div>
      {chapters}
      <section className="pan atelier" aria-labelledby="t-atelier" hidden={step !== "prompt"}>
        <div className="tete-pan">
          <h2 id="t-atelier">{copy.prompt.title}</h2>
          <b>
            {score}/{FRAMING_FIELDS.length}
          </b>
        </div>
        <p>{copy.prompt.lead}</p>
        <div className="duo">
          {FRAMING_FIELDS.map((field) => (
            <Field
              key={field}
              label={copy.prompt.fields[field].label}
              hint={copy.prompt.fields[field].hint}
              placeholder={copy.prompt.fields[field].placeholder}
              value={values[field]}
              onChange={update(field)}
              maxLength={field === "goal" || field === "problem" ? 600 : 400}
              multiline
              rows={3}
            />
          ))}
        </div>
      </section>
      <section className="pan atelier" aria-labelledby="t-sas" hidden={step !== "gate"}>
        <div className="tete-pan">
          <h2 id="t-sas">{copy.gate.title}</h2>
          <b>
            {answers.filter((value) => value !== null).length}/{GATE_QUESTIONS}
          </b>
        </div>
        <p>{copy.gate.lead}</p>
        <Field
          label={copy.gate.nameLabel}
          placeholder={copy.gate.namePlaceholder}
          value={gateName}
          maxLength={80}
          onChange={(event) => setGateName(event.target.value)}
        />
        <ol className="sas">
          {Array.from({ length: GATE_QUESTIONS }, (_, index) => (
            <li key={index}>
              <span className="mq dispo" aria-hidden="true">
                {index + 1}
              </span>
              <p id={`sas-q${index + 1}`}>{copy.gate.questions[index]}</p>
              <div className="duo-p" role="group" aria-labelledby={`sas-q${index + 1}`}>
                {([true, false] as const).map((value) => (
                  <button
                    key={String(value)}
                    type="button"
                    className={`btn${answers[index] === value ? (value ? "oui" : "non") : ""}`}
                    aria-pressed={answers[index] === value}
                    onClick={() => answer(index, value)}
                  >
                    {value ? copy.gate.yes : copy.gate.no}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ol>
      </section>
      <aside
        className="parch sur-papier fixe"
        aria-label={step === "prompt" ? copy.prompt.output : result.title}
      >
        {step === "prompt" ? (
          <>
            {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- le texte défile */}
            <div className="parch-c" role="group" aria-label={copy.prompt.output} tabIndex={0}>
              <h3>{copy.prompt.output}</h3>
              <div className="sous">
                <span className={`puce ${LEVEL_TONE[level]}`}>
                  {copy.prompt.score.replace("{score}", String(score))}
                </span>
              </div>
              <pre ref={output}>{prompt}</pre>
              {complete ? null : <p id="prompt-incomplet">{copy.prompt.incomplete}</p>}
              <p className="retour" role="status">
                {message}
              </p>
            </div>
            <div className="pied-p">
              <div className="duo-p">
                <button type="button" className="btn or" data-sound="valide" onClick={copyPrompt}>
                  <Icon name="copy" />
                  {copy.prompt.copy}
                </button>
              </div>
              <div className="duo-p">
                <button
                  type="button"
                  className="btn"
                  onClick={exportSheet}
                  aria-disabled={!complete || exporting}
                  aria-describedby={complete ? undefined : "prompt-incomplet"}
                >
                  <Icon name="download" />
                  {exporting ? copy.prompt.exportingShort : copy.prompt.export}
                </button>
                <button
                  type="button"
                  className="btn"
                  data-sound="retour"
                  onClick={() => {
                    setValues(EMPTY_FRAMING);
                    setMessage("");
                  }}
                >
                  {copy.prompt.clear}
                </button>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="parch-c" aria-live="polite">
              <h3>{name || copy.gate.nameLabel}</h3>
              <div className="sous">
                <span className={`puce ${VERDICT_TONE[verdict]}`}>{copy.gate.verdict}</span>
              </div>
              <Gain value={result.title}>{null}</Gain>
              <p>{result.text}</p>
            </div>
            <div className="pied-p">
              <div className="duo-p">
                <button
                  type="button"
                  className="btn"
                  data-sound="retour"
                  onClick={() => {
                    setAnswers([...EMPTY_GATE]);
                    setGateName("");
                  }}
                >
                  <Icon name="refresh" />
                  {copy.gate.reset}
                </button>
              </div>
            </div>
          </>
        )}
      </aside>
    </main>
  );
}
