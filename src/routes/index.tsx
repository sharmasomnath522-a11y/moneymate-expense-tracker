import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Bell, ChartPie, Download, ShieldCheck, Target, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/app/logo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MoneyMate — Smart Expense Tracker" },
      { name: "description", content: "MoneyMate helps you track income and expenses, set budgets and understand your money with clear analytics." },
      { property: "og:title", content: "MoneyMate — Smart Expense Tracker" },
      { property: "og:description", content: "Track income, expenses and budgets with beautiful analytics." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const FEATURES = [
  { icon: Wallet, title: "Every rupee, recorded", body: "Log income and expenses with categories, payment methods and notes in seconds." },
  { icon: Target, title: "Budgets that warn you", body: "Monthly and category limits with alerts at 80% and when you go over." },
  { icon: ChartPie, title: "Analytics that explain", body: "Daily, weekly and monthly reports, category breakdowns and savings trends." },
  { icon: Bell, title: "Notification center", body: "Budget warnings collected in one place so nothing slips past." },
  { icon: Download, title: "Export anytime", body: "Download transactions and monthly reports as CSV for your records." },
  { icon: ShieldCheck, title: "Private by design", body: "Your data is visible only to you, protected by secure sign-in." },
];

function Landing() {
  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-glow" aria-hidden="true" />
      <header className="relative mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <Logo />
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost"><Link to="/auth">Log in</Link></Button>
          <Button asChild className="bg-gradient-primary shadow-elegant"><Link to="/auth" search={{ mode: "signup" }}>Get started</Link></Button>
        </div>
      </header>
      <main className="relative mx-auto max-w-6xl px-6">
        <section className="animate-rise mx-auto max-w-3xl pb-16 pt-14 text-center sm:pt-24">
          <span className="inline-flex items-center gap-2 rounded-full border bg-card/60 px-3 py-1 text-xs font-medium text-muted-foreground">
            <span className="size-1.5 rounded-full bg-success" /> Free personal finance tracker
          </span>
          <h1 className="mt-6 text-4xl font-bold leading-tight sm:text-6xl">
            Know where your money goes. <span className="text-gradient">Keep more of it.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
            MoneyMate turns your everyday spending into clear budgets, alerts and reports — so saving feels effortless.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" className="bg-gradient-primary shadow-elegant">
              <Link to="/auth" search={{ mode: "signup" }}>Create free account <ArrowRight className="size-4" /></Link>
            </Button>
            <Button asChild size="lg" variant="outline"><Link to="/auth">I already have an account</Link></Button>
          </div>
        </section>
        <section className="grid gap-4 pb-24 sm:grid-cols-2 lg:grid-cols-3" aria-label="Features">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-2xl border bg-card p-6 shadow-card transition-transform hover:-translate-y-0.5">
              <span className="inline-flex size-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-lg font-semibold">{title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{body}</p>
            </div>
          ))}
        </section>
      </main>
      <footer className="relative border-t py-6 text-center text-xs text-muted-foreground">© {new Date().getFullYear()} MoneyMate</footer>
    </div>
  );
}
