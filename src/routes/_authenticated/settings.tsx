import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/app/states";
import { useProfile, useUpdateProfile, useUser } from "@/lib/data";
import { CURRENCIES } from "@/lib/finance";
import { useTheme } from "@/hooks/use-theme";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Settings — MoneyMate" }, { name: "description", content: "Profile settings." }, { property: "og:title", content: "Settings — MoneyMate" }, { property: "og:description", content: "Profile settings." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Settings,
});

function Settings() {
  const p = useProfile();
  const user = useUser();
  const update = useUpdateProfile();
  const { theme, setTheme } = useTheme();
  const [name, setName] = useState(p.full_name);
  const [currency, setCurrency] = useState(p.currency);
  const [budget, setBudget] = useState(String(p.monthly_budget));
  const [alerts, setAlerts] = useState(p.budget_alerts);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const b = Number(budget);
    if (name.trim().length > 80 || !(b >= 0)) return;
    update.mutate({ full_name: name.trim(), currency, monthly_budget: b, budget_alerts: alerts });
  };
  return (
    <>
      <PageHeader title="Settings" description={user.email} />
      <form onSubmit={submit} className="max-w-xl space-y-5 rounded-2xl border bg-card p-6 shadow-card">
        <div className="space-y-1.5"><Label htmlFor="s-name">Full name</Label><Input id="s-name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} /></div>
        <div className="space-y-1.5"><Label htmlFor="s-cur">Currency</Label><Select value={currency} onValueChange={setCurrency}><SelectTrigger id="s-cur"><SelectValue /></SelectTrigger><SelectContent>{CURRENCIES.map((c) => <SelectItem key={c.code} value={c.code}>{c.label}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-1.5"><Label htmlFor="s-budget">Overall monthly budget</Label><Input id="s-budget" type="number" min="0" step="0.01" value={budget} onChange={(e) => setBudget(e.target.value)} /></div>
        <div className="flex items-center justify-between"><Label htmlFor="s-alerts">Budget warning notifications</Label><Switch id="s-alerts" checked={alerts} onCheckedChange={setAlerts} /></div>
        <div className="flex items-center justify-between"><Label htmlFor="s-theme">Dark mode</Label><Switch id="s-theme" checked={theme === "dark"} onCheckedChange={(v) => setTheme(v ? "dark" : "light")} /></div>
        <Button type="submit" disabled={update.isPending}>Save settings</Button>
      </form>
    </>
  );
}
