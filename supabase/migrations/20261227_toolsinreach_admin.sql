begin;
create table public.tir_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table public.tir_site_config (
  id smallint primary key default 1 check (id = 1),
  headline text not null check (char_length(headline) between 1 and 100),
  description text not null check (char_length(description) between 1 and 180),
  announcement text not null default '' check (char_length(announcement) <= 240),
  hidden_tools text[] not null default '{}'::text[] check (cardinality(hidden_tools) <= 218 and array_position(hidden_tools, null::text) is null),
  revision bigint not null default 1 check (revision > 0),
  updated_at timestamptz not null default now()
);
create table public.tir_admin_audit (
  id bigint generated always as identity primary key,
  changed_at timestamptz not null default now(),
  actor uuid references auth.users(id) on delete set null,
  revision bigint not null,
  previous_config jsonb not null,
  new_config jsonb not null
);
insert into public.tir_site_config(id,headline,description) values(1,'What do you need to do?','218 free browser tools. Find the right tool in seconds.');
alter table public.tir_admins enable row level security;
alter table public.tir_site_config enable row level security;
alter table public.tir_admin_audit enable row level security;
revoke all on public.tir_admins, public.tir_site_config, public.tir_admin_audit from public, anon, authenticated;
grant select(user_id) on public.tir_admins to authenticated;
grant select on public.tir_site_config to anon, authenticated;
grant update(headline,description,announcement,hidden_tools) on public.tir_site_config to authenticated;
grant select on public.tir_admin_audit to authenticated;
create policy tir_admin_read_self on public.tir_admins for select to authenticated using (user_id=(select auth.uid()));
create policy tir_config_public_read on public.tir_site_config for select to anon, authenticated using (true);
create policy tir_config_admin_update on public.tir_site_config for update to authenticated using (exists(select 1 from public.tir_admins a where a.user_id=(select auth.uid()))) with check(exists(select 1 from public.tir_admins a where a.user_id=(select auth.uid())));
create policy tir_audit_admin_read on public.tir_admin_audit for select to authenticated using(exists(select 1 from public.tir_admins a where a.user_id=(select auth.uid())));
create function public.tir_record_config_revision() returns trigger language plpgsql security definer set search_path='' as $$
begin
 new.revision:=old.revision+1;
 new.updated_at:=pg_catalog.now();
 insert into public.tir_admin_audit(actor,revision,previous_config,new_config)
 values(auth.uid(),new.revision,pg_catalog.to_jsonb(old),pg_catalog.to_jsonb(new));
 return new;
end;
$$;
revoke all on function public.tir_record_config_revision() from public, anon, authenticated;
create trigger tir_site_config_revision before update on public.tir_site_config for each row execute function public.tir_record_config_revision();
commit;
