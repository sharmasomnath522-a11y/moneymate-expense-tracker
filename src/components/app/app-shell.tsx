import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import {
  ArrowLeftRight, Bell, ChartPie, LayoutDashboard, LogOut, Menu, Moon, Plus, Settings, Sun, Tags, Target,
  AlertTriangle, CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Logo } from "./logo";
import { useTheme } from "@/hooks/use-theme";
import { useTxDialog } from "@/hooks/use-tx-dialog";
import { useNotifications } from "@/hooks/use-notifications";
import { useProfile, useUser } from "@/lib/data";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/transactions", label: "Transactions", icon: ArrowLeftRight },
  { to: "/budgets", label: "Budgets", icon: Target },
  { to: "/analytics", label: "Analytics", icon: ChartPie },
  { to: "/categories", label: "Categories", icon: Tags },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="space-y-1" aria-label="Main">
      {NAV.map(({ to, label, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          activeProps={{ className: "bg-sidebar-accent !text-sidebar-accent-foreground shadow-card" }}
        >
          <Icon className="size-4" aria-hidden="true" />
          {label}
        </Link>
      ))}
    </nav>
  );
}

function useSignOut() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  return async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };
}

function NotificationBell() {
  const { items, unread, read, markAllRead } = useNotifications();
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}>
          <Bell className="size-5" />
          {unread > 0 && (
            <span className="absolute right-1.5 top-1.5 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground">
              {unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <p className="text-sm font-semibold">Notifications</p>
          {unread > 0 && (
            <button className="text-xs font-medium text-primary hover:underline" onClick={markAllRead}>Mark all read</button>
          )}
        </div>
        <div className="max-h-80 overflow-y-auto">
          {items.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-8 text-center text-sm text-muted-foreground">
              <CheckCircle2 className="size-6 text-success" />
              You're all caught up. Budget alerts will show here.
            </div>
          ) : (
            items.map((n) => (
              <div key={n.id} className={cn("flex gap-3 border-b px-4 py-3 last:border-0", !read.includes(n.id) && "bg-accent/40")}>
                <AlertTriangle className={cn("mt-0.5 size-4 shrink-0", n.level === "exceeded" ? "text-destructive" : "text-warning")} />
                <div className="min-w-0">
                  <p className="text-sm font-medium">{n.title}</p>
                  <p className="text-xs text-muted-foreground">{n.body}</p>
                </div>
              </div>
            ))
          )}
        </div>
        <div className="border-t p-2">
          <Button asChild variant="ghost" size="sm" className="w-full"><Link to="/budgets">Manage budgets</Link></Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function UserMenu() {
  const user = useUser();
  const profile = useProfile();
  const signOut = useSignOut();
  const name = profile.full_name || user.email?.split("@")[0] || "You";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-10 gap-2 rounded-full px-1.5 sm:pr-3" aria-label="Account menu">
          <Avatar className="size-8">
            <AvatarFallback className="bg-gradient-primary text-xs font-semibold text-primary-foreground">
              {name.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <span className="hidden max-w-32 truncate text-sm font-medium sm:inline">{name}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="font-normal">
          <p className="truncate text-sm font-medium">{name}</p>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><Link to="/settings"><Settings className="size-4" /> Profile settings</Link></DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void signOut()}><LogOut className="size-4" /> Log out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { theme, toggle } = useTheme();
  const { openNew } = useTxDialog();
  const signOut = useSignOut();
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r bg-sidebar p-4 lg:flex">
        <Link to="/dashboard" className="mb-8 px-2 pt-1"><Logo /></Link>
        <NavLinks />
        <div className="mt-auto space-y-3">
          <div className="rounded-2xl bg-gradient-primary p-4 text-primary-foreground shadow-elegant">
            <p className="text-sm font-semibold">Stay on track</p>
            <p className="mt-1 text-xs opacity-85">Set category budgets and get alerts before you overspend.</p>
            <Button asChild size="sm" variant="secondary" className="mt-3 w-full"><Link to="/budgets">Set budgets</Link></Button>
          </div>
          <Button variant="ghost" className="w-full justify-start gap-3 text-muted-foreground" onClick={() => void signOut()}>
            <LogOut className="size-4" /> Log out
          </Button>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b bg-background/80 px-4 backdrop-blur-xl sm:px-6">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu"><Menu className="size-5" /></Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 bg-sidebar p-4">
              <SheetHeader className="mb-6 p-0"><SheetTitle className="text-left"><Logo /></SheetTitle></SheetHeader>
              <NavLinks onNavigate={() => setOpen(false)} />
            </SheetContent>
          </Sheet>
          <Link to="/dashboard" className="lg:hidden"><Logo className="[&>span:last-child]:hidden sm:[&>span:last-child]:inline" /></Link>
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <Button onClick={() => openNew()} className="hidden bg-gradient-primary shadow-elegant sm:inline-flex">
              <Plus className="size-4" /> Add transaction
            </Button>
            <Button variant="ghost" size="icon" onClick={toggle} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}>
              {theme === "dark" ? <Sun className="size-5" /> : <Moon className="size-5" />}
            </Button>
            <NotificationBell />
            <UserMenu />
          </div>
        </header>

        <main key={pathname} className="animate-rise mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-6 lg:pb-10">{children}</main>
      </div>

      {/* Mobile bottom navigation */}
      <nav aria-label="Mobile" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-background/90 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
        {NAV.slice(0, 2).map(({ to, label, icon: Icon }) => (
          <MobileTab key={to} to={to} label={label} Icon={Icon} />
        ))}
        <div className="flex items-center justify-center">
          <Button size="icon" onClick={() => openNew()} className="-mt-6 size-14 rounded-full bg-gradient-primary shadow-elegant" aria-label="Add transaction">
            <Plus className="size-6" />
          </Button>
        </div>
        {NAV.slice(2, 4).map(({ to, label, icon: Icon }) => (
          <MobileTab key={to} to={to} label={label} Icon={Icon} />
        ))}
      </nav>
    </div>
  );
}

function MobileTab({ to, label, Icon }: { to: (typeof NAV)[number]["to"]; label: string; Icon: (typeof NAV)[number]["icon"] }) {
  return (
    <Link
      to={to}
      className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-muted-foreground"
      activeProps={{ className: "!text-primary" }}
    >
      <Icon className="size-5" aria-hidden="true" />
      {label}
    </Link>
  );
}
