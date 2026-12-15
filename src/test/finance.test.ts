import { describe, it, expect } from "vitest";
import { totals, budgetStatus, spendByCategory, timeSeries, toCSV } from "@/lib/finance";

describe("finance", () => {
  it("totals income, expenses and savings from transactions", () => {
    const t = totals([
      { type: "income", amount: 1000 },
      { type: "expense", amount: 250 },
      { type: "expense", amount: 150 },
    ]);
    expect(t).toEqual({ income: 1000, expense: 400, savings: 600, savingsRate: 60 });
  });
  it("warns at 80% of a budget and flags overspend", () => {
    expect(budgetStatus(79, 100).level).toBe("ok");
    expect(budgetStatus(80, 100).level).toBe("warning");
    expect(budgetStatus(120, 100)).toMatchObject({ level: "exceeded", remaining: -20 });
  });
  it("groups expenses by category", () => {
    const s = spendByCategory(
      [
        { type: "expense", amount: 10, category_id: "a" },
        { type: "expense", amount: 5, category_id: "a" },
        { type: "income", amount: 99, category_id: "a" },
      ],
      [{ id: "a", name: "Food", color: "#f00" }],
    );
    expect(s).toEqual([{ id: "a", name: "Food", color: "#f00", value: 15 }]);
  });
  it("buckets a monthly series including empty months", () => {
    const s = timeSeries([{ type: "expense", amount: 5, date: "2026-03-10" }], "2026-01-01", "2026-03-31", "month");
    expect(s.map((p) => p.expense)).toEqual([0, 0, 5]);
  });
  it("escapes CSV cells", () => {
    expect(toCSV([["a,b", 'x"y']])).toBe('"a,b","x""y"');
  });
});
