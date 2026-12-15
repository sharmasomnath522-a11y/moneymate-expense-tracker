import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { Suspense } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/app/app-shell";
import { TxDialogProvider } from "@/hooks/use-tx-dialog";
import { budgetsQuery, categoriesQuery, profileQuery, transactionsQuery } from "@/lib/data";
import { FullScreenLoader, PageSkeleton } from "@/components/app/states";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    return { user: { id: data.user.id, email: data.user.email ?? "" } };
  },
  loader: async ({ context }) => {
    const id = context.user.id;
    await Promise.all([
      context.queryClient.ensureQueryData(profileQuery(id)),
      context.queryClient.ensureQueryData(categoriesQuery(id)),
      context.queryClient.ensureQueryData(transactionsQuery(id)),
      context.queryClient.ensureQueryData(budgetsQuery(id)),
    ]);
  },
  pendingComponent: FullScreenLoader,
  component: Layout,
});

function Layout() {
  return (
    <TxDialogProvider>
      <AppShell>
        <Suspense fallback={<PageSkeleton />}>
          <Outlet />
        </Suspense>
      </AppShell>
    </TxDialogProvider>
  );
}
