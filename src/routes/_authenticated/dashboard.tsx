import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { ArrowDownRight, ArrowUpRight, PiggyBank, Wallet, Receipt } from "lucide-react";
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { EmptyState, PageHeader } from "@/components/app/states";
import { CategoryIcon } from "@/components/app/category-icon";
import { useCategories, useProfile, useTransactions } from "@/lib/data";
import { budgetStatus, formatMoney, monthEnd, monthStart, spendByCategory, timeSeries, totals, toISODate } from "@/lib/finance";
import { useTxDialog } from "@/hooks/use-tx-dialog";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — MoneyMate" }, { name: "description", content: "Your financial overview." }, { property: "og:title", content: "Dashboard — MoneyMate" }, { property: "og:description", content: "Your financial overview." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Dashboard,
});

function Dashboard() {
  const txs = useTransactions();
  const categories = useCategories();
  const profile = useProfile();
  const { openNew } = useTxDialog();
  const cur = profile.currency;
  const now = new Date();
  const from = monthStart(now), to = monthEnd(now);
  const all = totals(txs);
  const month = useMemo(() => txs.filter((t) => t.date >= from && t.date <= to), [txs, from, to]);
  const m = totals(month);
  const series = useMemo(() => timeSeries(txs, toISODate(new Date(now.getFullYear(), now.getMonth() - 5, 1)), to, "month"), [txs, to]);
  const pie = useMemo(() => spendByCategory(month, categories), [month, categories]);
  const budget = budgetStatus(m.expense, Number(profile.monthly_budget));
  const stats = [
    { label: "Total balance", value: all.savings, icon: Wallet },
    { label: "Total income", value: all.income, icon: ArrowUpRight },
    { label: "Total expenses", value: all.expense, icon: ArrowDownRight },
    { label: "Savings this month", value: m.savings, icon: PiggyBank },
  ];
  return (
    <>
      <PageHeader title="Dashboard" description="Here's how your money is doing." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, icon: I }) => (
          <div key={label} className="rounded-2xl border bg-card p-5 shadow-card">
            <div className="flex items-center justify-between text-sm text-muted-foreground">{label}<I className="size-4 text-primary" /></div>
            <p className="mt-3 text-2xl font-bold">{formatMoney(value, cur)}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 rounded-2xl border bg-card p-5 shadow-card">
        <div className="flex justify-between text-sm"><span className="font-semibold">Monthly budget</span>
          {Number(profile.monthly_budget) > 0 ? <span>{formatMoney(m.expense, cur)} / {formatMoney(Number(profile.monthly_budget), cur)}</span> : <Link to="/settings" className="text-primary">Set a monthly budget</Link>}
        </div>
        <Progress value={Math.min(budget.pct, 100)} className="mt-3" />
        <p className="mt-2 text-xs text-muted-foreground">Income {formatMoney(m.income, cur)} · Expenses {formatMoney(m.expense, cur)} · Savings rate {Math.round(m.savingsRate)}%</p>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border bg-card p-5 shadow-card lg:col-span-2">
          <h2 className="mb-4 font-semibold">Income vs expense</h2>
          <div className="h-64"><ResponsiveContainer><AreaChart data={series}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="label" stroke="var(--muted-foreground)" fontSize={12} /><YAxis stroke="var(--muted-foreground)" fontSize={12} tickFormatter={(v: number) => formatMoney(v, cur, true)} /><Tooltip formatter={(v: number) => formatMoney(v, cur)} contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12 }} /><Area dataKey="income" stroke="var(--chart-2)" fill="var(--chart-2)" fillOpacity={0.2} /><Area dataKey="expense" stroke="var(--chart-1)" fill="var(--chart-1)" fillOpacity={0.2} /></AreaChart></ResponsiveContainer></div>
        </div>
        <div className="rounded-2xl border bg-card p-5 shadow-card">
          <h2 className="mb-4 font-semibold">Spending by category</h2>
          {pie.length === 0 ? <p className="text-sm text-muted-foreground">No expenses this month.</p> : (
            <div className="h-64"><ResponsiveContainer><PieChart><Pie data={pie} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90}>{pie.map((p) => <Cell key={p.id} fill={p.color} />)}</Pie><Tooltip formatter={(v: number) => formatMoney(v, cur)} /></PieChart></ResponsiveContainer></div>
          )}
        </div>
      </div>
      <div className="mt-4 rounded-2xl border bg-card p-5 shadow-card">
        <div className="mb-4 flex items-center justify-between"><h2 className="font-semibold">Recent transactions</h2><Button asChild variant="ghost" size="sm"><Link to="/transactions">View all</Link></Button></div>
        {txs.length === 0 ? <EmptyState icon={Receipt} title="No transactions yet" description="Add your first income or expense to see your dashboard come alive." action={<Button onClick={() => openNew()}>Add transaction</Button>} /> : (
          <ul className="divide-y">{txs.slice(0, 6).map((t) => { const c = categories.find((x) => x.id === t.category_id); return (
            <li key={t.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-3"><CategoryIcon icon={c?.icon} color={c?.color} /><div className="min-w-0"><p className="truncate text-sm font-medium">{t.title}</p><p className="text-xs text-muted-foreground">{c?.name ?? "Uncategorized"} · {t.date}</p></div><span className={t.type === "income" ? "font-semibold text-success" : "font-semibold"}>{t.type === "income" ? "+" : "−"}{formatMoney(Number(t.amount), cur)}</span></li>); })}</ul>
        )}
      </div>
    </>
  );
}
