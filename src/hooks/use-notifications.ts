import { useCallback, useEffect, useMemo, useState } from "react";
import { useBudgets, useCategories, useProfile, useTransactions } from "@/lib/data";
import { budgetStatus, formatMoney, monthEnd, monthStart, type BudgetLevel } from "@/lib/finance";

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  level: BudgetLevel | "info";
}

const KEY = "mm-read-notifications";

export function useNotifications() {
  const profile = useProfile();
  const budgets = useBudgets();
  const categories = useCategories();
  const txs = useTransactions();
  const [read, setRead] = useState<string[]>([]);

  useEffect(() => {
    try {
      setRead(JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[]);
    } catch {
      setRead([]);
    }
  }, []);

  const items = useMemo<AppNotification[]>(() => {
    const now = new Date();
    const from = monthStart(now);
    const to = monthEnd(now);
    const monthTx = txs.filter((t) => t.type === "expense" && t.date >= from && t.date <= to);
    const cur = profile.currency;
    const out: AppNotification[] = [];
    if (!profile.budget_alerts) return out;
    const total = monthTx.reduce((s, t) => s + Number(t.amount), 0);
    const overall = budgetStatus(total, Number(profile.monthly_budget));
    if (overall.level !== "ok") {
      out.push({
        id: `overall-${from}-${overall.level}`,
        level: overall.level,
        title: overall.level === "exceeded" ? "Monthly budget exceeded" : "Monthly budget almost used",
        body: `You've spent ${formatMoney(total, cur)} of ${formatMoney(Number(profile.monthly_budget), cur)} (${Math.round(overall.pct)}%).`,
      });
    }
    for (const b of budgets.filter((x) => x.month === from)) {
      const cat = categories.find((c) => c.id === b.category_id);
      const spent = monthTx.filter((t) => t.category_id === b.category_id).reduce((s, t) => s + Number(t.amount), 0);
      const st = budgetStatus(spent, Number(b.amount));
      if (st.level === "ok") continue;
      out.push({
        id: `cat-${b.id}-${st.level}`,
        level: st.level,
        title: `${cat?.name ?? "Category"} budget ${st.level === "exceeded" ? "exceeded" : "at " + Math.round(st.pct) + "%"}`,
        body: `${formatMoney(spent, cur)} spent of ${formatMoney(Number(b.amount), cur)} limit.`,
      });
    }
    return out;
  }, [profile, budgets, categories, txs]);

  const markAllRead = useCallback(() => {
    const ids = [...new Set([...read, ...items.map((i) => i.id)])].slice(-200);
    setRead(ids);
    localStorage.setItem(KEY, JSON.stringify(ids));
  }, [read, items]);

  const unread = items.filter((i) => !read.includes(i.id)).length;
  return { items, unread, read, markAllRead };
}
