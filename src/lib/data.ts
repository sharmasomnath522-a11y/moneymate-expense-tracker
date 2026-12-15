import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Budget, Category, Profile, Transaction, TxType } from "./finance";

const authRoute = getRouteApi("/_authenticated");

export function useUser() {
  return authRoute.useRouteContext().user;
}

function fail(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

export const profileQuery = (userId: string) =>
  queryOptions({
    queryKey: ["profile", userId],
    queryFn: async (): Promise<Profile> => {
      const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
      fail(error);
      if (data) return data;
      const { data: created, error: e2 } = await supabase.from("profiles").insert({ id: userId }).select("*").single();
      fail(e2);
      return created as Profile;
    },
  });

export const categoriesQuery = (userId: string) =>
  queryOptions({
    queryKey: ["categories", userId],
    queryFn: async (): Promise<Category[]> => {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .eq("user_id", userId)
        .order("is_default", { ascending: false })
        .order("name");
      fail(error);
      return data ?? [];
    },
  });

const PAGE = 1000;
export const transactionsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["transactions", userId],
    queryFn: async (): Promise<Transaction[]> => {
      const all: Transaction[] = [];
      for (let offset = 0; ; ) {
        const { data, error } = await supabase
          .from("transactions")
          .select("*")
          .eq("user_id", userId)
          .order("date", { ascending: false })
          .order("created_at", { ascending: false })
          .order("id")
          .range(offset, offset + PAGE - 1);
        fail(error);
        const rows = data ?? [];
        all.push(...rows);
        if (rows.length === 0) break;
        offset += rows.length;
        if (rows.length < PAGE) break;
      }
      return all;
    },
  });

export const budgetsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["budgets", userId],
    queryFn: async (): Promise<Budget[]> => {
      const { data, error } = await supabase.from("budgets").select("*").eq("user_id", userId).order("month", { ascending: false });
      fail(error);
      return data ?? [];
    },
  });

export function useProfile() {
  return useSuspenseQuery(profileQuery(useUser().id)).data;
}
export function useCategories() {
  return useSuspenseQuery(categoriesQuery(useUser().id)).data;
}
export function useTransactions() {
  return useSuspenseQuery(transactionsQuery(useUser().id)).data;
}
export function useBudgets() {
  return useSuspenseQuery(budgetsQuery(useUser().id)).data;
}

function useInvalidate(...keys: string[]) {
  const qc = useQueryClient();
  return () => Promise.all(keys.map((k) => qc.invalidateQueries({ queryKey: [k] })));
}

const onError = (e: Error) => toast.error(e.message || "Something went wrong");

export interface TransactionInput {
  type: TxType;
  title: string;
  amount: number;
  category_id: string | null;
  date: string;
  payment_method: string;
  notes: string | null;
}

export function useSaveTransaction() {
  const user = useUser();
  const invalidate = useInvalidate("transactions");
  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: TransactionInput }) => {
      if (id) {
        const { error } = await supabase.from("transactions").update(input).eq("id", id);
        fail(error);
      } else {
        const { error } = await supabase.from("transactions").insert({ ...input, user_id: user.id });
        fail(error);
      }
    },
    onSuccess: (_d, v) => {
      toast.success(v.id ? "Transaction updated" : "Transaction added");
      return invalidate();
    },
    onError,
  });
}

export function useDeleteTransaction() {
  const invalidate = useInvalidate("transactions");
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("transactions").delete().eq("id", id);
      fail(error);
    },
    onSuccess: () => {
      toast.success("Transaction deleted");
      return invalidate();
    },
    onError,
  });
}

export interface CategoryInput {
  name: string;
  type: TxType;
  color: string;
  icon: string;
}

export function useSaveCategory() {
  const user = useUser();
  const invalidate = useInvalidate("categories");
  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: CategoryInput }) => {
      const { error } = id
        ? await supabase.from("categories").update(input).eq("id", id)
        : await supabase.from("categories").insert({ ...input, user_id: user.id });
      if (error?.code === "23505") throw new Error("A category with this name already exists");
      fail(error);
    },
    onSuccess: (_d, v) => {
      toast.success(v.id ? "Category updated" : "Category created");
      return invalidate();
    },
    onError,
  });
}

export function useDeleteCategory() {
  const invalidate = useInvalidate("categories", "transactions", "budgets");
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("categories").delete().eq("id", id);
      fail(error);
    },
    onSuccess: () => {
      toast.success("Category deleted");
      return invalidate();
    },
    onError,
  });
}

export function useSaveBudget() {
  const user = useUser();
  const invalidate = useInvalidate("budgets");
  return useMutation({
    mutationFn: async (input: { category_id: string; month: string; amount: number }) => {
      const { error } = await supabase
        .from("budgets")
        .upsert({ ...input, user_id: user.id }, { onConflict: "user_id,category_id,month" });
      fail(error);
    },
    onSuccess: () => {
      toast.success("Budget saved");
      return invalidate();
    },
    onError,
  });
}

export function useDeleteBudget() {
  const invalidate = useInvalidate("budgets");
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("budgets").delete().eq("id", id);
      fail(error);
    },
    onSuccess: () => {
      toast.success("Budget removed");
      return invalidate();
    },
    onError,
  });
}

export function useUpdateProfile() {
  const user = useUser();
  const invalidate = useInvalidate("profile");
  return useMutation({
    mutationFn: async (input: Partial<Pick<Profile, "full_name" | "currency" | "monthly_budget" | "budget_alerts">>) => {
      const { error } = await supabase.from("profiles").update(input).eq("id", user.id);
      fail(error);
    },
    onSuccess: () => {
      toast.success("Settings saved");
      return invalidate();
    },
    onError,
  });
}
