/**
 * Dates de la Boussole, au jour près. Dakar vit à l'heure UTC, toute l'année : une
 * date « AAAA-MM-JJ » se lit en UTC, sans décalage.
 */
const DAY = 86_400_000;
const YMD = /^(\d{4})-(\d{2})-(\d{2})$/;

/** La date du jour, ou d'un instant donné, en « AAAA-MM-JJ ». */
export function ymd(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

/** Une date « AAAA-MM-JJ » valide, ou null. */
export function parseYmd(value: string): Date | null {
  const match = YMD.exec(value);
  if (!match) return null;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return ymd(date) === value ? date : null;
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY);
}

/** Le lundi de la semaine d'une date. */
export function mondayOf(date: Date): Date {
  const day = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  return addDays(day, -((day.getUTCDay() + 6) % 7));
}

/** Jours entiers de `from` à `to` (négatif si `to` est passé). */
export function daysBetween(from: string, to: string): number | null {
  const a = parseYmd(from);
  const b = parseYmd(to);
  return a && b ? Math.round((b.getTime() - a.getTime()) / DAY) : null;
}

const SHORT = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });

/** « 4 déc. » */
export function shortDate(date: Date): string {
  return SHORT.format(date);
}
