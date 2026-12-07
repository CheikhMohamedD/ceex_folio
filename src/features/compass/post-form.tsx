"use client";

import { Copy } from "lucide-react";
import { useState } from "react";
import { ActionForm, SubmitButton, type FormMessages } from "@/components/coulisses/action-form";
import { SelectField } from "@/components/coulisses/select-field";
import { buttonClasses } from "@/components/ui/button-classes";
import { Field } from "@/components/ui/field";
import {
  MAX_POST_LENGTH,
  postPreview,
  type Pillar,
  type PostLang,
  type PostStatus,
} from "@/lib/compass/posts";
import { cn } from "@/lib/cn";
import { savePost } from "./post-actions";

export type PostFormCopy = {
  title: string;
  pillar: string;
  lang: string;
  status: string;
  date: string;
  dateHint: string;
  body: string;
  bodyHint: string;
  /** « {count} / 3 000 caractères ». */
  count: string;
  preview: string;
  previewEmpty: string;
  more: string;
  results: string;
  impressions: string;
  reactions: string;
  comments: string;
  followers: string;
  copy: string;
  copied: string;
  copyFailed: string;
  optional: string;
  pillars: ReadonlyArray<{ value: Pillar; label: string }>;
  langs: ReadonlyArray<{ value: PostLang; label: string }>;
  statuses: ReadonlyArray<{ value: PostStatus; label: string }>;
};

export type PostFormValues = {
  id?: string;
  title?: string;
  pillar: Pillar;
  lang: PostLang;
  status: PostStatus;
  date: string | null;
  body?: string;
  impressions?: number | null;
  reactions?: number | null;
  comments?: number | null;
  followers?: number | null;
};

type PostFormProps = {
  copy: PostFormCopy;
  submit: string;
  messages: FormMessages;
  values: PostFormValues;
};

const NUMBER = new Intl.NumberFormat("fr-FR");

/** Un post : le texte, ce que LinkedIn en montre, puis ses résultats une fois publié. */
export function PostForm({ copy, submit, messages, values }: PostFormProps) {
  const [body, setBody] = useState(values.body ?? "");
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const preview = postPreview(body);

  async function copyBody() {
    try {
      await navigator.clipboard.writeText(body);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  return (
    <ActionForm action={savePost} messages={messages} className="flex flex-col gap-4">
      <input type="hidden" name="id" value={values.id ?? ""} />
      <Field
        label={copy.title}
        name="title"
        required
        maxLength={200}
        defaultValue={values.title ?? ""}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          name="pillar"
          label={copy.pillar}
          defaultValue={values.pillar}
          options={copy.pillars}
        />
        <SelectField
          name="lang"
          label={copy.lang}
          defaultValue={values.lang}
          options={copy.langs}
        />
        <SelectField
          name="status"
          label={copy.status}
          defaultValue={values.status}
          options={copy.statuses}
        />
        <Field
          label={copy.date}
          hint={copy.dateHint}
          name="date"
          type="date"
          defaultValue={values.date ?? ""}
        />
      </div>
      <div className="flex flex-col gap-1">
        <Field
          label={copy.body}
          optional={copy.optional}
          hint={copy.bodyHint}
          name="body"
          multiline
          rows={8}
          maxLength={MAX_POST_LENGTH}
          value={body}
          onChange={(event) => {
            setBody(event.target.value);
            setCopyState("idle");
          }}
        />
        <p
          className={cn(
            "self-end meta text-ink-soft",
            body.length >= MAX_POST_LENGTH && "text-error",
          )}
        >
          {copy.count.replace("{count}", NUMBER.format(body.length))}
        </p>
      </div>
      <div className="flex flex-col gap-1.5">
        <p className="font-display text-[0.9375rem] font-semibold">{copy.preview}</p>
        <p className="rounded-sheet border border-rule bg-paper px-3.5 py-3 wrap-break-word whitespace-pre-line">
          {body.trim() ? (
            <>
              {preview.text}
              {preview.cut ? <span className="text-ink-soft"> {copy.more}</span> : null}
            </>
          ) : (
            <span className="text-ink-soft">{copy.previewEmpty}</span>
          )}
        </p>
      </div>
      <details>
        <summary className="inline-flex min-h-11 cursor-pointer items-center font-display text-[0.9375rem] font-semibold">
          {copy.results}
        </summary>
        <div className="grid gap-4 pt-2 sm:grid-cols-2">
          {(["impressions", "reactions", "comments", "followers"] as const).map((name) => (
            <Field
              key={name}
              label={copy[name]}
              optional={copy.optional}
              name={name}
              type="number"
              inputMode="numeric"
              min={0}
              defaultValue={values[name] ?? ""}
            />
          ))}
        </div>
      </details>
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton pendingLabel={messages.saving}>{submit}</SubmitButton>
        <button
          type="button"
          onClick={copyBody}
          disabled={!body.trim()}
          className={buttonClasses("secondary")}
        >
          <Copy size={20} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
          {copy.copy}
        </button>
        <p aria-live="polite" className="text-sm empty:hidden">
          {copyState === "copied" ? copy.copied : copyState === "failed" ? copy.copyFailed : null}
        </p>
      </div>
    </ActionForm>
  );
}
