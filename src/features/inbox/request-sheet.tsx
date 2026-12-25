import { getTranslations } from "next-intl/server";
import { SubmitButton, type FormMessages } from "@/components/coulisses/action-form";
import { Icon } from "@/components/coulisses/icon";
import { Panel } from "@/components/coulisses/panel";
import { Gain, Parchment, Passage, type Tag } from "@/components/coulisses/parchment";
import { REQUEST_STATUSES, type RequestStatus } from "@/lib/contact/status";
import type { InboxRequest } from "@/server/repositories/client-requests.repo";
import { moveRequest } from "./actions";
import { StatusForm } from "./status-form";

const DATE = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Africa/Dakar",
});

const BRIEF_FIELDS = [
  "message",
  "projectType",
  "goal",
  "problem",
  "audience",
  "context",
  "constraints",
  "budgetRange",
  "deadline",
  "successCriterion",
] as const;
const OPTION_FIELDS = new Set(["projectType", "budgetRange", "deadline"]);

/** L'étape suivante d'une demande : une affaire avance, elle ne saute pas. */
const NEXT: Partial<Record<RequestStatus, RequestStatus>> = {
  NEW: "QUALIFIED",
  QUALIFIED: "IN_DISCUSSION",
  IN_DISCUSSION: "WON",
};
export const REQUEST_TONE: Record<RequestStatus, Tag["tone"]> = {
  NEW: "dispo",
  QUALIFIED: undefined,
  IN_DISCUSSION: undefined,
  WON: "fait",
  LOST: "verrou",
};

/** La fiche d'une demande : qui, ce qu'il demande, comment lui répondre, et l'étape suivante. */
export async function RequestSheet({
  request,
  messages,
}: {
  request: InboxRequest;
  messages: FormMessages;
}) {
  const t = await getTranslations("coulisses.requests");
  const tContact = await getTranslations("contact.options");

  const valueOf = (field: (typeof BRIEF_FIELDS)[number]) => {
    const value = request[field];
    const key = `${field}.${value}` as "projectType.site";
    return value && OPTION_FIELDS.has(field) && tContact.has(key) ? tContact(key) : value;
  };
  const next = NEXT[request.status];

  return (
    <Parchment
      image="free"
      title={request.name}
      tags={[{ text: t(`status.${request.status}`), tone: REQUEST_TONE[request.status] }]}
      aside={t(`channel.${request.channel}`)}
      actions={
        <>
          <div className="duo-p">
            {next ? (
              <form action={moveRequest}>
                <input type="hidden" name="id" value={request.id} />
                <input type="hidden" name="status" value={next} />
                <SubmitButton
                  className="btn or"
                  shortcut="a"
                  hint={t(`next.${next as "WON"}`)}
                  pendingLabel={messages.saving}
                  sound="acquis"
                >
                  {t(`next.${next as "WON"}`)}
                </SubmitButton>
              </form>
            ) : null}
          </div>
          {request.email ? (
            <a
              className="btn"
              href={`mailto:${request.email}`}
              aria-label={t("write", { name: request.name, email: request.email })}
              data-key="e"
              data-hint={t("email")}
            >
              {t("email")}
            </a>
          ) : null}
          {request.whatsapp ? (
            <a
              className="btn"
              href={`https://wa.me/${request.whatsapp.replace(/\D/g, "")}`}
              rel="noreferrer"
              target="_blank"
              data-key="w"
              data-hint={t("whatsapp")}
            >
              {t("whatsapp")}
            </a>
          ) : null}
          <Panel
            trigger={t("statusForm.trigger")}
            shortcut="m"
            hint={t("statusForm.trigger")}
            eyebrow={t("statusForm.label")}
            title={request.name}
            closeLabel={t("statusForm.close")}
          >
            <StatusForm
              id={request.id}
              status={request.status}
              options={REQUEST_STATUSES.map((status) => ({
                value: status,
                label: t(`status.${status}`),
              }))}
              label={t("statusForm.label")}
              submit={t("statusForm.submit")}
              messages={messages}
            />
          </Panel>
        </>
      }
    >
      {request.qualificationScore !== null ? (
        <Gain value={`${request.qualificationScore}/4`}>
          {t("score")}
          <br />
          {t("received", { date: DATE.format(request.createdAt) })}
        </Gain>
      ) : (
        <p>{t("received", { date: DATE.format(request.createdAt) })}</p>
      )}
      {request.via ? <p>{t("via", { via: request.via })}</p> : null}
      <ul>
        {request.email ? (
          <li className="ligne">
            <Icon name="mail" />
            <span>{request.email}</span>
          </li>
        ) : null}
        {request.whatsapp ? (
          <li className="ligne">
            <Icon name="brand-whatsapp" />
            <span>{request.whatsapp}</span>
          </li>
        ) : null}
        <li className="ligne">
          <Icon name="message-circle" />
          <span>{t("locale", { locale: request.locale })}</span>
        </li>
      </ul>
      {BRIEF_FIELDS.map((field) => (
        <Passage key={field} title={t(`fields.${field}`)} text={valueOf(field)} />
      ))}
    </Parchment>
  );
}
