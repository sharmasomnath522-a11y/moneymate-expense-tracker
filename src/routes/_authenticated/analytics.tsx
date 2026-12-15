import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/app/states";
import { useCategories, useProfile, useTransactions } from "@/lib/data";
import { downloadFile, formatMoney, monthEnd, monthStart, spendByCategory, timeSeries, toCSV, totals, toISODate, type Granularity } from "@/lib/finance";

export const Route = createFileRoute("/_authenticated/analytics")({
  head: () => ({ meta: [{ title: "Analytics — MoneyMate" }, { name: "description", content: "Reports and insights." }, { property: "og:title", content: "Analytics — MoneyMate" }, { property: "og:description", content: "Reports and insights." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Analytics,
});

const tip = { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12 };

function Analytics() {
  const txs = useTransactions();
  const cats = useCategories();
  const { currency } = useProfile();
  const now = new Date();
  const [g, setG] = useState<Granularity>("day");
  const [from, setFrom] = useState(toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29)));
  const [to, setTo] = useState(toISODate(now));
  const preset = (v: Granularity) => { setG(v); const d = new Date(); setTo(toISODate(d)); setFrom(toISODate(v === "day" ? new Date(d.getFullYear(), d.getMonth(), d.getDate() - 29) : v === "week" ? new Date(d.getFullYear(), d.getMonth(), d.getDate() - 83) : new Date(d.getFullYear(), d.getMonth() - 11, 1))); };
  const range = useMemo(() => txs.filter((t) => t.date >= from && t.date <= to), [txs, from, to]);
  const series = useMemo(() => (from <= to ? timeSeries(range, from, to, g) : []), [range, from, to, g]);
  const pie = useMemo(() => spendByCategory(range, cats), [range, cats]);
  const t = totals(range);
  const fmt = (v: number) => formatMoney(v, currency, true);
  const downloadMonthly = () => {
    const f = monthStart(now), e = monthEnd(now);
    const m = txs.filter((x) => x.date >= f && x.date <= e);
    const mt = totals(m);
    const rows: (string | number)[][] = [["MoneyMate monthly report", f.slice(0, 7)], [], ["Income", mt.income.toFixed(2)], ["Expenses", mt.expense.toFixed(2)], ["Savings", mt.savings.toFixed(2)], ["Savings rate %", mt.savingsRate.toFixed(1)], [], ["Category", "Spent"], ...spendByCategory(m, cats).map((s) => [s.name, s.value.toFixed(2)]), [], ["Date", "Title", "Type", "Amount"], ...m.map((x) => [x.date, x.title, x.type, Number(x.amount).toFixed(2)])];
    downloadFile(toCSV(rows), `moneymate-report-${f.slice(0, 7)}.csv`);
  };
  return (
    <>
      <PageHeader title="Analytics" description="Reports for any date range." actions={<Button variant="outline" onClick={downloadMonthly}><Download className="size-4" /> Monthly report</Button>} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Tabs value={g} onValueChange={(v) => preset(v as Granularity)}><TabsList><TabsTrigger value="day">Daily</TabsTrigger><TabsTrigger value="week">Weekly</TabsTrigger><TabsTrigger value="month">Monthly</TabsTrigger></TabsList></Tabs>
        <Input type="date" className="w-auto" value={from} onChange={(e) => e.target.value && setFrom(e.target.value)} aria-label="From" />
        <Input type="date" className="w-auto" value={to} onChange={(e) => e.target.value && setTo(e.target.value)} aria-label="To" />
      </div>
      <div className="grid gap-4 sm:grid-cols-4">
        {[["Income", t.income], ["Expenses", t.expense], ["Savings", t.savings]].map(([l, v]) => <div key={l as string} className="rounded-2xl border bg-card p-4 shadow-card"><p className="text-sm text-muted-foreground">{l}</p><p className="mt-1 text-xl font-bold">{formatMoney(v as number, currency)}</p></div>)}
        <div className="rounded-2xl border bg-card p-4 shadow-card"><p className="text-sm text-muted-foreground">Savings rate</p><p className="mt-1 text-xl font-bold">{Math.round(t.savingsRate)}%</p></div>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border bg-card p-5 shadow-card"><h2 className="mb-3 font-semibold">Income vs expense</h2><div className="h-72"><ResponsiveContainer><BarChart data={series}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="label" fontSize={11} stroke="var(--muted-foreground)" /><YAxis fontSize={11} stroke="var(--muted-foreground)" tickFormatter={fmt} /><Tooltip contentStyle={tip} formatter={(v: number) => formatMoney(v, currency)} /><Legend /><Bar dataKey="income" fill="var(--chart-2)" radius={[6, 6, 0, 0]} /><Bar dataKey="expense" fill="var(--chart-1)" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div></div>
        <div className="rounded-2xl border bg-card p-5 shadow-card"><h2 className="mb-3 font-semibold">Savings trend</h2><div className="h-72"><ResponsiveContainer><LineChart data={series}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="label" fontSize={11} stroke="var(--muted-foreground)" /><YAxis fontSize={11} stroke="var(--muted-foreground)" tickFormatter={fmt} /><Tooltip contentStyle={tip} formatter={(v: number) => formatMoney(v, currency)} /><Line dataKey="savings" stroke="var(--chart-3)" strokeWidth={2} dot={false} /></LineChart></ResponsiveContainer></div></div>
        <div className="rounded-2xl border bg-card p-5 shadow-card lg:col-span-2"><h2 className="mb-3 font-semibold">Category-wise spending</h2>{pie.length === 0 ? <p className="text-sm text-muted-foreground">No expenses in this range.</p> : <div className="grid gap-4 md:grid-cols-2"><div className="h-64"><ResponsiveContainer><PieChart><Pie data={pie} dataKey="value" nameKey="name" innerRadius={55} outerRadius={95}>{pie.map((p) => <Cell key={p.id} fill={p.color} />)}</Pie><Tooltip formatter={(v: number) => formatMoney(v, currency)} /></PieChart></ResponsiveContainer></div><ul className="space-y-2">{pie.map((p) => <li key={p.id} className="flex justify-between text-sm"><span className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ backgroundColor: p.color }} />{p.name}</span><span>{formatMoney(p.value, currency)} · {t.expense ? Math.round((p.value / t.expense) * 100) : 0}%</span></li>)}</ul></div>}</div>
      </div>
    </>
  );
}
