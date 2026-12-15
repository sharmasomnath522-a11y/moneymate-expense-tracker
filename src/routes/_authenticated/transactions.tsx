import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Download, Pencil, Receipt, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState, PageHeader } from "@/components/app/states";
import { CategoryIcon } from "@/components/app/category-icon";
import { ConfirmDialog } from "@/components/app/confirm-dialog";
import { useCategories, useDeleteTransaction, useProfile, useTransactions } from "@/lib/data";
import { downloadFile, formatMoney, paymentLabel, transactionsCSV } from "@/lib/finance";
import { useTxDialog } from "@/hooks/use-tx-dialog";

export const Route = createFileRoute("/_authenticated/transactions")({
  head: () => ({ meta: [{ title: "Transactions — MoneyMate" }, { name: "description", content: "Manage your transactions." }, { property: "og:title", content: "Transactions — MoneyMate" }, { property: "og:description", content: "Manage your transactions." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Transactions,
});

function Transactions() {
  const txs = useTransactions();
  const categories = useCategories();
  const { currency } = useProfile();
  const del = useDeleteTransaction();
  const { openNew, openEdit } = useTxDialog();
  const [q, setQ] = useState("");
  const [type, setType] = useState("all");
  const [cat, setCat] = useState("all");
  const [sort, setSort] = useState("date-desc");
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    const r = txs.filter((t) => (type === "all" || t.type === type) && (cat === "all" || t.category_id === cat) && (!s || t.title.toLowerCase().includes(s) || (t.notes ?? "").toLowerCase().includes(s)));
    const [k, d] = sort.split("-");
    const dir = d === "asc" ? 1 : -1;
    return [...r].sort((a, b) => dir * (k === "amount" ? Number(a.amount) - Number(b.amount) : a.date.localeCompare(b.date)));
  }, [txs, q, type, cat, sort]);
  return (
    <>
      <PageHeader title="Transactions" description={`${list.length} of ${txs.length} transactions`} actions={<>
        <Button variant="outline" disabled={list.length === 0} onClick={() => downloadFile(transactionsCSV(list, categories), "moneymate-transactions.csv")}><Download className="size-4" /> Export CSV</Button>
        <Button onClick={() => openNew()}>Add transaction</Button></>} />
      <div className="mb-4 grid gap-2 sm:grid-cols-4">
        <Input placeholder="Search title or notes" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        <Select value={type} onValueChange={setType}><SelectTrigger aria-label="Type"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All types</SelectItem><SelectItem value="income">Income</SelectItem><SelectItem value="expense">Expense</SelectItem></SelectContent></Select>
        <Select value={cat} onValueChange={setCat}><SelectTrigger aria-label="Category"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All categories</SelectItem>{categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name} ({c.type})</SelectItem>)}</SelectContent></Select>
        <Select value={sort} onValueChange={setSort}><SelectTrigger aria-label="Sort"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="date-desc">Newest first</SelectItem><SelectItem value="date-asc">Oldest first</SelectItem><SelectItem value="amount-desc">Highest amount</SelectItem><SelectItem value="amount-asc">Lowest amount</SelectItem></SelectContent></Select>
      </div>
      {list.length === 0 ? <EmptyState icon={Receipt} title="No transactions found" description="Try changing filters or add a new transaction." /> : (
        <ul className="divide-y rounded-2xl border bg-card shadow-card">{list.map((t) => { const c = categories.find((x) => x.id === t.category_id); return (
          <li key={t.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-4">
            <CategoryIcon icon={c?.icon} color={c?.color} />
            <div className="min-w-0"><p className="truncate font-medium">{t.title}</p><p className="truncate text-xs text-muted-foreground">{c?.name ?? "Uncategorized"} · {t.date} · {paymentLabel(t.payment_method)}{t.notes ? ` · ${t.notes}` : ""}</p></div>
            <div className="flex items-center gap-1"><span className={t.type === "income" ? "mr-2 font-semibold text-success" : "mr-2 font-semibold"}>{t.type === "income" ? "+" : "−"}{formatMoney(Number(t.amount), currency)}</span>
              <Button variant="ghost" size="icon" aria-label="Edit" onClick={() => openEdit(t)}><Pencil className="size-4" /></Button>
              <ConfirmDialog title="Delete transaction?" description="This can't be undone." onConfirm={() => del.mutate(t.id)} trigger={<Button variant="ghost" size="icon" aria-label="Delete"><Trash2 className="size-4" /></Button>} />
            </div>
          </li>); })}</ul>
      )}
    </>
  );
}
