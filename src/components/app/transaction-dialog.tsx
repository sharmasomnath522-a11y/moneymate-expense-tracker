import { useEffect, useState, type ReactNode } from "react";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCategories, useSaveTransaction } from "@/lib/data";
import { PAYMENT_METHODS, toISODate, type Transaction, type TxType } from "@/lib/finance";

const schema = z.object({
  title: z.string().trim().min(1, "Title is required").max(100, "Keep it under 100 characters"),
  amount: z.coerce.number({ message: "Enter an amount" }).positive("Amount must be greater than 0").max(1e11, "Amount is too large"),
  category_id: z.string().min(1, "Pick a category"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
  payment_method: z.string().min(1),
  notes: z.string().trim().max(500, "Notes must be under 500 characters"),
});

type Errors = Partial<Record<keyof z.infer<typeof schema>, string>>;

export function TransactionDialog({
  open, onOpenChange, transaction, defaultType = "expense",
}: { open: boolean; onOpenChange: (o: boolean) => void; transaction?: Transaction | null; defaultType?: TxType }) {
  const categories = useCategories();
  const save = useSaveTransaction();
  const [type, setType] = useState<TxType>(defaultType);
  const [form, setForm] = useState({ title: "", amount: "", category_id: "", date: toISODate(new Date()), payment_method: "upi", notes: "" });
  const [errors, setErrors] = useState<Errors>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (transaction) {
      setType(transaction.type as TxType);
      setForm({
        title: transaction.title,
        amount: String(transaction.amount),
        category_id: transaction.category_id ?? "",
        date: transaction.date,
        payment_method: transaction.payment_method,
        notes: transaction.notes ?? "",
      });
    } else {
      setType(defaultType);
      setForm({ title: "", amount: "", category_id: "", date: toISODate(new Date()), payment_method: "upi", notes: "" });
    }
  }, [open, transaction, defaultType]);

  const options = categories.filter((c) => c.type === type);
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const r = schema.safeParse(form);
    if (!r.success) {
      const errs: Errors = {};
      for (const issue of r.error.issues) {
        const k = issue.path[0] as keyof Errors;
        if (!errs[k]) errs[k] = issue.message;
      }
      setErrors(errs);
      return;
    }
    save.mutate(
      {
        ...(transaction ? { id: transaction.id } : {}),
        input: { ...r.data, type, notes: r.data.notes || null },
      },
      { onSuccess: () => onOpenChange(false) },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{transaction ? "Edit transaction" : "New transaction"}</DialogTitle>
          <DialogDescription>Record money coming in or going out.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Tabs
            value={type}
            onValueChange={(v) => {
              setType(v as TxType);
              set("category_id", "");
            }}
          >
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="expense">Expense</TabsTrigger>
              <TabsTrigger value="income">Income</TabsTrigger>
            </TabsList>
          </Tabs>
          <Field label="Title" id="tx-title" error={errors.title}>
            <Input id="tx-title" value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Groceries" maxLength={100} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Amount" id="tx-amount" error={errors.amount}>
              <Input id="tx-amount" type="number" inputMode="decimal" step="0.01" min="0" value={form.amount} onChange={(e) => set("amount", e.target.value)} placeholder="0.00" />
            </Field>
            <Field label="Date" id="tx-date" error={errors.date}>
              <Input id="tx-date" type="date" value={form.date} onChange={(e) => set("date", e.target.value)} />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category" id="tx-category" error={errors.category_id}>
              <Select value={form.category_id} onValueChange={(v) => set("category_id", v)}>
                <SelectTrigger id="tx-category" className="w-full"><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>
                  {options.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Payment method" id="tx-method">
              <Select value={form.payment_method} onValueChange={(v) => set("payment_method", v)}>
                <SelectTrigger id="tx-method" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map((p) => (
                    <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <Field label="Notes (optional)" id="tx-notes" error={errors.notes}>
            <Textarea id="tx-notes" value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={3} maxLength={500} />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending && <Loader2 className="size-4 animate-spin" />}
              {transaction ? "Save changes" : "Add transaction"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function Field({ label, id, error, children }: { label: string; id: string; error?: string | undefined; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive" role="alert">{error}</p>}
    </div>
  );
}
