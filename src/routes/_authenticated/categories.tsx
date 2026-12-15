import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/app/states";
import { CategoryIcon, COLORS, ICONS } from "@/components/app/category-icon";
import { ConfirmDialog } from "@/components/app/confirm-dialog";
import { useCategories, useDeleteCategory, useSaveCategory } from "@/lib/data";
import type { TxType } from "@/lib/finance";

export const Route = createFileRoute("/_authenticated/categories")({
  head: () => ({ meta: [{ title: "Categories — MoneyMate" }, { name: "description", content: "Manage categories." }, { property: "og:title", content: "Categories — MoneyMate" }, { property: "og:description", content: "Manage categories." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Categories,
});

function Categories() {
  const cats = useCategories();
  const save = useSaveCategory();
  const del = useDeleteCategory();
  const [name, setName] = useState("");
  const [type, setType] = useState<TxType>("expense");
  const [icon, setIcon] = useState("tag");
  const [color, setColor] = useState(COLORS[0] ?? "#8b5cf6");
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (!n || n.length > 40) return;
    save.mutate({ input: { name: n, type, icon, color } }, { onSuccess: () => setName("") });
  };
  return (
    <>
      <PageHeader title="Categories" description="Default and custom categories." />
      <form onSubmit={add} className="mb-6 grid gap-2 rounded-2xl border bg-card p-4 shadow-card sm:grid-cols-5">
        <Input placeholder="New category name" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} aria-label="Category name" required />
        <Select value={type} onValueChange={(v) => setType(v as TxType)}><SelectTrigger aria-label="Type"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="expense">Expense</SelectItem><SelectItem value="income">Income</SelectItem></SelectContent></Select>
        <Select value={icon} onValueChange={setIcon}><SelectTrigger aria-label="Icon"><SelectValue /></SelectTrigger><SelectContent>{Object.keys(ICONS).map((k) => <SelectItem key={k} value={k}>{k}</SelectItem>)}</SelectContent></Select>
        <div className="flex flex-wrap items-center gap-1">{COLORS.map((c) => <button type="button" key={c} aria-label={`Color ${c}`} onClick={() => setColor(c)} className={`size-6 rounded-full ${color === c ? "ring-2 ring-ring ring-offset-2 ring-offset-background" : ""}`} style={{ backgroundColor: c }} />)}</div>
        <Button type="submit" disabled={save.isPending || !name.trim()}>Add category</Button>
      </form>
      {(["expense", "income"] as const).map((t) => (
        <section key={t} className="mb-6"><h2 className="mb-3 font-semibold capitalize">{t}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{cats.filter((c) => c.type === t).map((c) => (
            <div key={c.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border bg-card p-3 shadow-card">
              <CategoryIcon icon={c.icon} color={c.color} /><span className="truncate font-medium">{c.name}{c.is_default && <span className="ml-2 text-xs text-muted-foreground">default</span>}</span>
              <ConfirmDialog title={`Delete ${c.name}?`} description="Transactions keep their amounts but become uncategorized; budgets for it are removed." onConfirm={() => del.mutate(c.id)} trigger={<Button variant="ghost" size="icon" aria-label={`Delete ${c.name}`}><Trash2 className="size-4" /></Button>} />
            </div>))}</div>
        </section>
      ))}
    </>
  );
}
