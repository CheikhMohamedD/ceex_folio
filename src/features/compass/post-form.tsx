"use client";

import { useState } from "react";
import { announce } from "@/components/coulisses/toast";
import { ActionForm, type FormMessages } from "@/components/coulisses/action-form";
import { Icon } from "@/components/coulisses/icon";
import { ChoiceField, Field, SelectField } from "@/components/coulisses/field";
import {
  MAX_POST_LENGTH,
  postPreview,
  type Pillar,
  type PostLang,
  type PostStatus,
} from "@/lib/compass/posts";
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
  const preview = postPreview(body);

  async function copyBody() {
    try {
      await navigator.clipboard.writeText(body);
      announce(copy.copied);
    } catch {
      announce(copy.copyFailed);
    }
  }

  return (
    <ActionForm
      action={savePost}
      messages={messages}
      submit={submit}
      extra={
        <button type="button" className="fant" onClick={copyBody} disabled={!body.trim()}>
          <Icon name="copy" />
          {copy.copy}
        </button>
      }
    >
      <input type="hidden" name="id" value={values.id ?? ""} />
      <Field
        label={copy.title}
        name="title"
        required
        maxLength={200}
        defaultValue={values.title ?? ""}
      />
      <div className="duo">
        <SelectField
          name="pillar"
          label={copy.pillar}
          defaultValue={values.pillar}
          options={copy.pillars}
        />
        <ChoiceField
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
      <Field
        label={copy.body}
        optional={copy.count.replace("{count}", NUMBER.format(body.length))}
        hint={copy.bodyHint}
        name="body"
        multiline
        rows={8}
        maxLength={MAX_POST_LENGTH}
        value={body}
        onChange={(event) => setBody(event.target.value)}
      />
      <div className="hc">
        <span>{copy.preview}</span>
        <p className="apercu">
          {body.trim() ? (
            <>
              {preview.text}
              {preview.cut ? <em> {copy.more}</em> : null}
            </>
          ) : (
            <em>{copy.previewEmpty}</em>
          )}
        </p>
      </div>
      <fieldset className="groupe">
        <legend>{copy.results}</legend>
        <div className="quatuor">
          {(["impressions", "reactions", "comments", "followers"] as const).map((name) => (
            <Field
              key={name}
              label={copy[name]}
              name={name}
              type="number"
              inputMode="numeric"
              min={0}
              defaultValue={values[name] ?? ""}
            />
          ))}
        </div>
      </fieldset>
    </ActionForm>
  );
}
