import { describe, expect, it } from "vitest";
import { daysBetween, mondayOf, parseYmd, shortDate, ymd } from "./dates";

describe("dates de la Boussole", () => {
  it("lit et écrit les dates AAAA-MM-JJ en UTC, et refuse les dates impossibles", () => {
    expect(ymd(parseYmd("2026-12-09") ?? new Date(0))).toBe("2026-12-09");
    expect(parseYmd("2026-02-30")).toBeNull();
    expect(parseYmd("09/12/2026")).toBeNull();
  });

  it("trouve le lundi d'une semaine, dimanche compris", () => {
    expect(ymd(mondayOf(new Date(Date.UTC(2026, 11, 13))))).toBe("2026-12-07");
    expect(ymd(mondayOf(new Date(Date.UTC(2026, 11, 7))))).toBe("2026-12-07");
  });

  it("compte les jours entre deux dates", () => {
    expect(daysBetween("2026-12-07", "2027-01-15")).toBe(39);
    expect(daysBetween("2026-12-07", "x")).toBeNull();
  });

  it("écrit une date courte en français", () => {
    expect(shortDate(new Date(Date.UTC(2026, 11, 4)))).toBe("4 déc.");
  });
});
