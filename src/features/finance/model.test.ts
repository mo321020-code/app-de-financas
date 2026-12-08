import { describe, it, expect } from "vitest";
import {
  filterTransactions,
  summarize,
  createMockTransactions,
  validTransaction,
  expenseChange,
  type Transaction,
} from "./model";
const now = new Date("2026-12-08T12:00:00");
const rows: Transaction[] = [
  {
    id: "1",
    description: "Salário",
    amount: 3500,
    type: "income",
    category: "Outros",
    date: "2026-12-08",
    notes: "",
  },
  {
    id: "2",
    description: "Mercado",
    amount: 280,
    type: "expense",
    category: "Alimentação",
    date: "2026-12-08",
    notes: "",
  },
  {
    id: "3",
    description: "Combustível",
    amount: 180,
    type: "expense",
    category: "Transporte",
    date: "2026-12-02",
    notes: "",
  },
  {
    id: "4",
    description: "Cinema",
    amount: 60,
    type: "expense",
    category: "Lazer",
    date: "2026-12-01",
    notes: "",
  },
];
describe("Finance rules", () => {
  it("totals only income as entradas", () => expect(summarize(rows, "30", now).income).toBe(3500));
  it("excludes income from expenses", () => expect(summarize(rows, "30", now).expense).toBe(520));
  it("divides expenses by 30 selected days", () =>
    expect(summarize(rows, "30", now).average).toBe(520 / 30));
  it("divides expenses by 7 selected days", () =>
    expect(summarize(filterTransactions(rows, "7", "all", now), "7", now).average).toBe(460 / 7));
  it("uses inclusive seven days, excluding the eighth day", () =>
    expect(filterTransactions(rows, "7", "all", now).map((r) => r.id)).toEqual(["1", "2", "3"]));
  it("applies category to all calculations", () => {
    const s = summarize(filterTransactions(rows, "30", "Alimentação", now), "30", now);
    expect(s.income).toBe(0);
    expect(s.expense).toBe(280);
  });
  it("finds the biggest expense category", () =>
    expect(summarize(rows, "30", now).top).toEqual({ name: "Alimentação", value: 280 }));
  it("calculates category percentage using expenses only", () =>
    expect(summarize(rows, "30", now).percentage).toBe((280 / 520) * 100));
  it("provides at least 35 unique demo transactions", () => {
    const demo = createMockTransactions(now);
    expect(demo.length).toBeGreaterThanOrEqual(35);
    expect(new Set(demo.map((r) => r.id)).size).toBe(demo.length);
  });
  it("rejects zero and negative amounts", () => {
    const row = rows[0];
    if (!row) throw new Error("fixture missing");
    expect(validTransaction({ ...row, amount: 0 })).toBe(false);
    expect(validTransaction({ ...row, amount: -1 })).toBe(false);
    expect(validTransaction({ ...row, amount: 35 })).toBe(true);
  });
  it("requires a nonblank description", () => {
    const row = rows[0];
    if (!row) throw new Error("fixture missing");
    expect(validTransaction({ ...row, description: " " })).toBe(false);
  });
  it("returns zero with no expenses", () => expect(summarize([], "30", now).average).toBe(0));
  it("does not compare all-time spending with a shorter previous period", () =>
    expect(expenseChange("all", 300, 100)).toBeNull());
  it("does not compare spending without previous expense data", () =>
    expect(expenseChange("30", 300, 0)).toBeNull());
  it("compares spending when a matching previous period has expenses", () =>
    expect(expenseChange("30", 300, 200)).toBe(50));
});
