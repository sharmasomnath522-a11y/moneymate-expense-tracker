create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  currency text not null default 'INR',
  monthly_budget numeric(14,2) not null default 0,
  budget_alerts boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "own profile select" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "own profile insert" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "own profile update" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  type text not null check (type in ('income','expense')),
  color text not null default '#8b5cf6',
  icon text not null default 'tag',
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, name, type)
);
create index categories_user_idx on public.categories(user_id);
grant select, insert, update, delete on public.categories to authenticated;
grant all on public.categories to service_role;
alter table public.categories enable row level security;
create policy "own categories select" on public.categories for select to authenticated using (user_id = (select auth.uid()));
create policy "own categories insert" on public.categories for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own categories update" on public.categories for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own categories delete" on public.categories for delete to authenticated using (user_id = (select auth.uid()));

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  type text not null check (type in ('income','expense')),
  title text not null check (char_length(title) between 1 and 100),
  amount numeric(14,2) not null check (amount > 0),
  date date not null default current_date,
  payment_method text not null default 'cash',
  notes text check (notes is null or char_length(notes) <= 500),
  created_at timestamptz not null default now()
);
create index transactions_user_date_idx on public.transactions(user_id, date desc);
create index transactions_category_idx on public.transactions(category_id);
grant select, insert, update, delete on public.transactions to authenticated;
grant all on public.transactions to service_role;
alter table public.transactions enable row level security;
create policy "own tx select" on public.transactions for select to authenticated using (user_id = (select auth.uid()));
create policy "own tx insert" on public.transactions for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own tx update" on public.transactions for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own tx delete" on public.transactions for delete to authenticated using (user_id = (select auth.uid()));

create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  month date not null,
  amount numeric(14,2) not null check (amount > 0),
  created_at timestamptz not null default now(),
  unique (user_id, category_id, month)
);
create index budgets_category_idx on public.budgets(category_id);
grant select, insert, update, delete on public.budgets to authenticated;
grant all on public.budgets to service_role;
alter table public.budgets enable row level security;
create policy "own budgets select" on public.budgets for select to authenticated using (user_id = (select auth.uid()));
create policy "own budgets insert" on public.budgets for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own budgets update" on public.budgets for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own budgets delete" on public.budgets for delete to authenticated using (user_id = (select auth.uid()));

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name) values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''));
  insert into public.categories (user_id, name, type, color, icon, is_default) values
    (new.id,'Food','expense','#f97316','utensils',true),
    (new.id,'Shopping','expense','#ec4899','shopping-bag',true),
    (new.id,'Transport','expense','#06b6d4','car',true),
    (new.id,'Bills','expense','#eab308','receipt',true),
    (new.id,'Entertainment','expense','#a855f7','film',true),
    (new.id,'Health','expense','#ef4444','heart-pulse',true),
    (new.id,'Education','expense','#3b82f6','graduation-cap',true),
    (new.id,'Other','expense','#64748b','tag',true),
    (new.id,'Salary','income','#22c55e','briefcase',true),
    (new.id,'Freelance','income','#14b8a6','laptop',true),
    (new.id,'Other','income','#64748b','tag',true);
  return new;
end; $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end; $$;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();