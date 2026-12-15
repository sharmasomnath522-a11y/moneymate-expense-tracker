import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Target, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState, PageHeader } from "@/components/app/states";
import { CategoryIcon } from "@/components/app/category-icon";
import { ConfirmDialog } from "@/components/app/confirm-dialog";
import { useBudgets, useCategories, useDeleteBudget, useProfile, useSaveBudget, useTransactions } from "@/lib/data";
import { budgetStatus, formatMoney, monthEnd, parseISODate } from "@/lib/finance";

export const Route = createFileRoute("/_authenticated/budgets")({
  head: () => ({ meta: [{ title: "Budgets — MoneyMate" }, { name: "description", content: "Monthly budgets." }, { property: "og:title", content: "Budgets — MoneyMate" }, { property: "og:description", content: "Monthly budgets." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Budgets,
});

function Budgets() {
  const cats = useCategories().filter((c) => c.type === "expense");
  const budgets = useBudgets();
  const txs = useTransactions();
  const { currency } = useProfile();
  const save = useSaveBudget();
  const del = useDeleteBudget();
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [cat, setCat] = useState("");
  const [amount, setAmount] = useState("");
  const from = `${month}-01`;
  const to = monthEnd(parseISODate(from));
  const list = budgets.filter((b) => b.month === from);
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const a = Number(amount);
    if (!cat || !(a > 0)) return;
    save.mutate({ category_id: cat, month: from, amount: a }, { onSuccess: () => setAmount("") });
  };
  return (
    <>
      <PageHeader title="Budgets" description="Category limits per month. Alerts fire at 80% and when exceeded." actions={<Input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} aria-label="Month" />} />
      <form onSubmit={add} className="mb-6 grid gap-2 rounded-2xl border bg-card p-4 shadow-card sm:grid-cols-3">
        <Select value={cat} onValueChange={setCat}><SelectTrigger aria-label="Category"><SelectValue placeholder="Category" /></SelectTrigger><SelectContent>{cats.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select>
        <Input type="number" min="1" step="0.01" placeholder="Limit amount" value={amount} onChange={(e) => setAmount(e.target.value)} aria-label="Limit amount" />
        <Button type="submit" disabled={save.isPending || !cat || !(Number(amount) > 0)}>Save budget</Button>
      </form>
      {list.length === 0 ? <EmptyState icon={Target} title="No budgets for this month" description="Set a limit for a category to track spending." /> : (
        <div className="grid gap-4 md:grid-cols-2">{list.map((b) => {
          const c = cats.find((x) => x.id === b.category_id);
          const spent = txs.filter((t) => t.type === "expense" && t.category_id === b.category_id && t.date >= from && t.date <= to).reduce((s, t) => s + Number(t.amount), 0);
          const st = budgetStatus(spent, Number(b.amount));
          return (
            <div key={b.id} className="rounded-2xl border bg-card p-5 shadow-card">
              <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3"><CategoryIcon icon={c?.icon} color={c?.color} /><span className="truncate font-semibold">{c?.name}</span>
                <ConfirmDialog title="Remove budget?" description="Spending is kept; only the limit is removed." confirmLabel="Remove" onConfirm={() => del.mutate(b.id)} trigger={<Button variant="ghost" size="icon" aria-label="Remove budget"><Trash2 className="size-4" /></Button>} /></div>
              <Progress value={Math.min(st.pct, 100)} className="mt-4" />
              <p className="mt-2 text-sm">{formatMoney(spent, currency)} of {formatMoney(Number(b.amount), currency)} · <span className={st.level === "exceeded" ? "text-destructive" : st.level === "warning" ? "text-warning" : "text-success"}>{st.remaining >= 0 ? `${formatMoney(st.remaining, currency)} left` : `${formatMoney(-st.remaining, currency)} over`}</span></p>
            </div>);
        })}</div>
      )}
    </>
  );
}
