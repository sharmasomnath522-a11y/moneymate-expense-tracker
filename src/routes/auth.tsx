import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { Loader2, MailCheck, TrendingUp, PiggyBank, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/app/logo";
import { Field } from "@/components/app/transaction-dialog";

type Mode = "login" | "signup" | "forgot";

export const Route = createFileRoute("/auth")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>): { mode?: Mode } => {
    const m = s["mode"];
    return m === "signup" || m === "forgot" || m === "login" ? { mode: m } : {};
  },
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) throw redirect({ to: "/dashboard" });
  },
  head: () => ({
    meta: [
      { title: "Sign in — MoneyMate" },
      { name: "description", content: "Sign in or create your MoneyMate account." },
      { property: "og:title", content: "Sign in — MoneyMate" },
      { property: "og:description", content: "Sign in or create your MoneyMate account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const email = z.string().trim().email("Enter a valid email").max(255);
const password = z.string().min(8, "Use at least 8 characters").max(72);
const name = z.string().trim().min(1, "Enter your name").max(80);

function AuthPage() {
  const { mode = "login" } = Route.useSearch();
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState<null | "signup" | "forgot">(null);

  const setMode = (m: Mode) => {
    setErrors({});
    setSent(null);
    navigate({ to: "/auth", search: m === "login" ? {} : { mode: m }, replace: true });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const shape =
      mode === "signup" ? z.object({ name, email, password }) : mode === "forgot" ? z.object({ email }) : z.object({ email, password: z.string().min(1, "Enter your password") });
    const r = shape.safeParse(values);
    if (!r.success) {
      const errs: Record<string, string> = {};
      for (const i of r.error.issues) errs[String(i.path[0])] ??= i.message;
      setErrors(errs);
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email: values.email.trim(), password: values.password });
        if (error) throw error;
        toast.success("Welcome back!");
        navigate({ to: "/dashboard" });
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: values.email.trim(),
          password: values.password,
          options: { emailRedirectTo: window.location.origin + "/dashboard", data: { full_name: values.name.trim() } },
        });
        if (error) throw error;
        if (data.session) navigate({ to: "/dashboard" });
        else setSent("signup");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(values.email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        setSent("forgot");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const set = (k: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement>) => setValues((v) => ({ ...v, [k]: e.target.value }));
  const title = mode === "signup" ? "Create your account" : mode === "forgot" ? "Reset your password" : "Welcome back";

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-gradient-primary p-12 text-primary-foreground lg:flex lg:flex-col">
        <Link to="/" className="[&_rect]:fill-primary-foreground/20"><Logo /></Link>
        <div className="my-auto max-w-md">
          <h2 className="text-4xl font-bold leading-tight">Your money, finally making sense.</h2>
          <p className="mt-4 opacity-85">Track spending, set smart budgets and watch your savings grow — all in one calm, beautiful place.</p>
          <ul className="mt-10 space-y-4">
            {[
              { icon: TrendingUp, t: "Income vs expense insights" },
              { icon: PiggyBank, t: "Savings analysis every month" },
              { icon: ShieldCheck, t: "Private, secure, yours alone" },
            ].map(({ icon: I, t }) => (
              <li key={t} className="flex items-center gap-3">
                <span className="inline-flex size-9 items-center justify-center rounded-xl bg-primary-foreground/15"><I className="size-4" /></span>
                {t}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="relative flex items-center justify-center p-6">
        <div className="pointer-events-none absolute inset-0 bg-glow lg:hidden" aria-hidden="true" />
        <div className="animate-rise relative w-full max-w-sm">
          <Link to="/" className="mb-10 inline-block lg:hidden"><Logo /></Link>
          {sent ? (
            <div className="text-center">
              <span className="mx-auto inline-flex size-12 items-center justify-center rounded-2xl bg-accent text-accent-foreground"><MailCheck className="size-6" /></span>
              <h1 className="mt-4 text-2xl font-bold">Check your email</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                {sent === "signup"
                  ? `We sent a confirmation link to ${values.email}. Click it to activate your account.`
                  : `If an account exists for ${values.email}, a password reset link is on its way.`}
              </p>
              <Button variant="outline" className="mt-6 w-full" onClick={() => setMode("login")}>Back to log in</Button>
            </div>
          ) : (
            <>
              <h1 className="text-3xl font-bold">{title}</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                {mode === "signup" ? "Start tracking in under a minute." : mode === "forgot" ? "We'll email you a link to set a new password." : "Log in to see your finances."}
              </p>
              <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
                {mode === "signup" && (
                  <Field label="Full name" id="name" error={errors["name"]}>
                    <Input id="name" autoComplete="name" value={values.name} onChange={set("name")} />
                  </Field>
                )}
                <Field label="Email" id="email" error={errors["email"]}>
                  <Input id="email" type="email" autoComplete="email" value={values.email} onChange={set("email")} placeholder="you@example.com" />
                </Field>
                {mode !== "forgot" && (
                  <div>
                    <Field label="Password" id="password" error={errors["password"]}>
                      <Input id="password" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} value={values.password} onChange={set("password")} />
                    </Field>
                    {mode === "login" && (
                      <button type="button" onClick={() => setMode("forgot")} className="mt-2 text-xs font-medium text-primary hover:underline">Forgot password?</button>
                    )}
                  </div>
                )}
                <Button type="submit" className="w-full bg-gradient-primary shadow-elegant" disabled={loading}>
                  {loading && <Loader2 className="size-4 animate-spin" />}
                  {mode === "signup" ? "Create account" : mode === "forgot" ? "Send reset link" : "Log in"}
                </Button>
              </form>
              <p className="mt-6 text-center text-sm text-muted-foreground">
                {mode === "signup" ? (
                  <>Already have an account? <button className="font-medium text-primary hover:underline" onClick={() => setMode("login")}>Log in</button></>
                ) : mode === "forgot" ? (
                  <button className="font-medium text-primary hover:underline" onClick={() => setMode("login")}>Back to log in</button>
                ) : (
                  <>New to MoneyMate? <button className="font-medium text-primary hover:underline" onClick={() => setMode("signup")}>Create an account</button></>
                )}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
