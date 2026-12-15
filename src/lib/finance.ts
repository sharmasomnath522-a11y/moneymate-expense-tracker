import type { Database } from "@/integrations/supabase/types";

export type Transaction = Database["public"]["Tables"]["transactions"]["Row"];
export type Category = Database["public"]["Tables"]["categories"]["Row"];
export type Budget = Database["public"]["Tables"]["budgets"]["Row"];
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type TxType = "income" | "expense";

export const CURRENCIES = [
  { code: "INR", label: "Indian Rupee (₹)", locale: "en-IN" },
  { code: "USD", label: "US Dollar ($)", locale: "en-US" },
  { code: "EUR", label: "Euro (€)", locale: "de-DE" },
  { code: "GBP", label: "British Pound (£)", locale: "en-GB" },
  { code: "JPY", label: "Japanese Yen (¥)", locale: "ja-JP" },
  { code: "AED", label: "UAE Dirham (د.إ)", locale: "en-AE" },
  { code: "CAD", label: "Canadian Dollar ($)", locale: "en-CA" },
  { code: "AUD", label: "Australian Dollar ($)", locale: "en-AU" },
  { code: "SGD", label: "Singapore Dollar ($)", locale: "en-SG" },
] as const;

export const PAYMENT_METHODS = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "card", label: "Card" },
  { value: "bank_transfer", label: "Bank transfer" },
  { value: "wallet", label: "Wallet" },
  { value: "other", label: "Other" },
] as const;

export function paymentLabel(v: string): string {
  return PAYMENT_METHODS.find((p) => p.value === v)?.label ?? v;
}

export function formatMoney(amount: number, currency = "INR", compact = false): string {
  const locale = CURRENCIES.find((c) => c.code === currency)?.locale ?? "en-IN";
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: compact ? 1 : 2,
      minimumFractionDigits: 0,
      notation: compact ? "compact" : "standard",
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

/** Local YYYY-MM-DD for a Date. */
export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseISODate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

export function monthStart(d: Date): string {
  return toISODate(new Date(d.getFullYear(), d.getMonth(), 1));
}
export function monthEnd(d: Date): string {
  return toISODate(new Date(d.getFullYear(), d.getMonth() + 1, 0));
}

export interface Totals {
  income: number;
  expense: number;
  savings: number;
  savingsRate: number;
}

export function totals(txs: Pick<Transaction, "type" | "amount">[]): Totals {
  let income = 0;
  let expense = 0;
  for (const t of txs) {
    const a = Number(t.amount);
    if (t.type === "income") income += a;
    else expense += a;
  }
  const savings = income - expense;
  return { income, expense, savings, savingsRate: income > 0 ? (savings / income) * 100 : 0 };
}

export function inRange(t: Pick<Transaction, "date">, from: string, to: string): boolean {
  return t.date >= from && t.date <= to;
}

export interface CategorySlice {
  id: string;
  name: string;
  color: string;
  value: number;
}

export function spendByCategory(
  txs: Pick<Transaction, "type" | "amount" | "category_id">[],
  categories: Pick<Category, "id" | "name" | "color">[],
  type: TxType = "expense",
): CategorySlice[] {
  const map = new Map<string, number>();
  for (const t of txs) {
    if (t.type !== type) continue;
    const key = t.category_id ?? "uncategorized";
    map.set(key, (map.get(key) ?? 0) + Number(t.amount));
  }
  return [...map.entries()]
    .map(([id, value]) => {
      const c = categories.find((x) => x.id === id);
      return { id, value, name: c?.name ?? "Uncategorized", color: c?.color ?? "#64748b" };
    })
    .sort((a, b) => b.value - a.value);
}

export type Granularity = "day" | "week" | "month";

export interface SeriesPoint {
  key: string;
  label: string;
  income: number;
  expense: number;
  savings: number;
}

function bucketKey(dateStr: string, g: Granularity): string {
  if (g === "day") return dateStr;
  if (g === "month") return dateStr.slice(0, 7);
  const d = parseISODate(dateStr);
  const dow = (d.getDay() + 6) % 7; // Monday start
  d.setDate(d.getDate() - dow);
  return toISODate(d);
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function bucketLabel(key: string, g: Granularity): string {
  if (g === "month") {
    const [y, m] = key.split("-");
    return `${MONTHS[Number(m) - 1] ?? ""} ${String(y).slice(2)}`;
  }
  const d = parseISODate(key);
  return `${d.getDate()} ${MONTHS[d.getMonth()] ?? ""}`;
}

/** Builds a continuous series (empty buckets included) between from and to. */
export function timeSeries(
  txs: Pick<Transaction, "type" | "amount" | "date">[],
  from: string,
  to: string,
  g: Granularity,
): SeriesPoint[] {
  const buckets = new Map<string, SeriesPoint>();
  const cursor = parseISODate(from);
  const end = parseISODate(to);
  let guard = 0;
  while (cursor <= end && guard < 1000) {
    const k = bucketKey(toISODate(cursor), g);
    if (!buckets.has(k)) buckets.set(k, { key: k, label: bucketLabel(k, g), income: 0, expense: 0, savings: 0 });
    if (g === "month") cursor.setMonth(cursor.getMonth() + 1, 1);
    else cursor.setDate(cursor.getDate() + (g === "week" ? 7 : 1));
    guard++;
  }
  const endKey = bucketKey(to, g);
  if (!buckets.has(endKey)) buckets.set(endKey, { key: endKey, label: bucketLabel(endKey, g), income: 0, expense: 0, savings: 0 });
  for (const t of txs) {
    if (t.date < from || t.date > to) continue;
    const p = buckets.get(bucketKey(t.date, g));
    if (!p) continue;
    if (t.type === "income") p.income += Number(t.amount);
    else p.expense += Number(t.amount);
  }
  return [...buckets.values()]
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((p) => ({ ...p, savings: p.income - p.expense }));
}

export type BudgetLevel = "ok" | "warning" | "exceeded";

export function budgetStatus(spent: number, limit: number) {
  const pct = limit > 0 ? (spent / limit) * 100 : 0;
  const level: BudgetLevel = limit <= 0 ? "ok" : pct >= 100 ? "exceeded" : pct >= 80 ? "warning" : "ok";
  return { pct, remaining: limit - spent, level };
}

function csvCell(v: string | number): string {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCSV(rows: (string | number)[][]): string {
  return rows.map((r) => r.map(csvCell).join(",")).join("\n");
}

export function transactionsCSV(txs: Transaction[], categories: Category[]): string {
  const header = ["Date", "Title", "Type", "Category", "Amount", "Payment method", "Notes"];
  const rows = txs.map((t) => [
    t.date,
    t.title,
    t.type,
    categories.find((c) => c.id === t.category_id)?.name ?? "Uncategorized",
    Number(t.amount).toFixed(2),
    paymentLabel(t.payment_method),
    t.notes ?? "",
  ]);
  return toCSV([header, ...rows]);
}

export function downloadFile(content: string, filename: string, mime = "text/csv;charset=utf-8") {
  const blob = new Blob(["\ufeff" + content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
