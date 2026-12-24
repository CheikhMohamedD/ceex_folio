import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Chapters } from "@/components/coulisses/chapters";
import { formMessages } from "@/components/coulisses/form-messages";
import type { CoulissesIcon } from "@/components/coulisses/icon";
import { Journal } from "@/components/coulisses/journal";
import { journalCopy, linkedEntry } from "@/components/coulisses/journal-copy";
import { getInbox, INBOX_LIMIT } from "@/features/inbox/queries";
import { RequestSheet } from "@/features/inbox/request-sheet";
import { shortDate } from "@/lib/compass/dates";
import { isRequestStatus, REQUEST_STATUSES, type RequestStatus } from "@/lib/contact/status";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: "fr", namespace: "coulisses.requests.meta" });
  return { title: t("title") };
}

const ICONS: Record<RequestStatus, CoulissesIcon> = {
  NEW: "sparkles",
  QUALIFIED: "filter",
  IN_DISCUSSION: "message-circle",
  WON: "trophy",
  LOST: "ban",
};
const TONES = {
  NEW: "dispo",
  QUALIFIED: "dispo",
  IN_DISCUSSION: "dispo",
  WON: "fait",
  LOST: "verrou",
} as const;

/** Les demandes : le journal de La Boussole, un chapitre par statut. */
export default async function RequestsPage({
  searchParams,
}: PageProps<"/[locale]/coulisses/demandes">) {
  const { statut, voir } = await searchParams;
  const status = isRequestStatus(statut) ? statut : undefined;
  const { requests, counts } = await getInbox(status);
  const [t, messages] = await Promise.all([getTranslations("coulisses.requests"), formMessages()]);
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  const shown = REQUEST_STATUSES.filter((value) => !status || value === status);

  return (
    <Journal
      title={t("title")}
      copy={await journalCopy(t("search"))}
      initial={linkedEntry(voir)}
      chapters={
        <Chapters
          label={t("filters.label")}
          current={status ?? "all"}
          items={[
            {
              key: "all",
              href: "/coulisses/demandes",
              icon: "mail",
              label: t("filters.all"),
              count: String(total),
            },
            ...REQUEST_STATUSES.map((value) => ({
              key: value,
              href: `/coulisses/demandes?statut=${value}`,
              icon: ICONS[value],
              label: t(`plural.${value}`),
              count: String(counts[value]),
              waiting: value === "NEW" && counts.NEW > 0,
            })),
          ]}
        />
      }
      empty={
        <p>
          {status ? t("emptyFiltered") : t("empty")}
          {requests.length === INBOX_LIMIT ? ` ${t("limit")}` : ""}
        </p>
      }
      groups={shown.map((value) => {
        const list = requests.filter((request) => request.status === value);
        return {
          key: value,
          title: t(`plural.${value}`),
          note: t("count", { count: list.length }),
          entries: list.map((request) => ({
            id: request.id,
            tone: TONES[value],
            icon: ICONS[value],
            title: request.name,
            notes: [
              { text: shortDate(request.createdAt) },
              ...((request.goal ?? request.message)
                ? [{ text: excerpt(request.goal ?? request.message ?? "") }]
                : []),
            ],
            value:
              request.qualificationScore === null
                ? undefined
                : { text: String(request.qualificationScore), unit: "/ 4" },
            detail: <RequestSheet request={request} messages={messages} />,
          })),
        };
      })}
    />
  );
}

const excerpt = (text: string) => (text.length > 70 ? `${text.slice(0, 68).trimEnd()}…` : text);
