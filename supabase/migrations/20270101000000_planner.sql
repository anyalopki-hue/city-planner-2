-- Project You: one private space per account.
-- Every row of a planner is one record: a task, a habit, a journal entry, one field of the settings.
-- The browser never needs more than the public (anon / publishable) key: the rules below decide what it may touch.

create schema if not exists private;
revoke all on schema private from public;

-- ————— rows —————
create sequence if not exists private.planner_rev;

create table if not exists public.planner_rows (
  user_id   uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  kind      text        not null check (kind in ('settings','categories','projects','tasks','series','habits','entries','goals','milestones','energy','mood','journal','vault','attachments','notes','focus','reports','satisfaction','offDays')),
  id        text        not null check (char_length(id) between 1 and 400),
  body      jsonb       check (body is null or pg_column_size(body) < 12000000),
  deleted   boolean     not null default false,
  edited_at timestamptz not null default now(),
  rev       bigint      not null default 0,
  primary key (user_id, kind, id),
  check (deleted = (body is null))
);
comment on table public.planner_rows is 'The planners of all accounts, one record per row. A deleted row stays as a mark, so other devices learn about it.';
create unique index if not exists planner_rows_rev on public.planner_rows (user_id, rev);

-- ————— history —————
create table if not exists public.planner_history (
  n         bigint      generated always as identity primary key,
  user_id   uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  kind      text        not null,
  id        text        not null,
  body      jsonb       not null,
  edited_at timestamptz not null,
  kept_at   timestamptz not null default now()
);
comment on table public.planner_history is 'Earlier versions of rows: the last ten of each, for ninety days.';
create index if not exists planner_history_row on public.planner_history (user_id, kind, id, n desc);
create index if not exists planner_history_new on public.planner_history (user_id, n desc);

-- Numbers every change in the order it is stored. One account writes at a time, so a device that asks
-- "what came after number N" can never miss a row that was still being written.
create or replace function private.planner_stamp() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.user_id is distinct from old.user_id then raise exception 'a row cannot change its owner' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));
  new.rev := nextval('private.planner_rev');
  new.edited_at := least(coalesce(new.edited_at, now()), now());
  return new;
end $$;

-- Readable text of a journal never stays behind once the journal is protected with a passcode.
create or replace function private.planner_keep() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.kind = 'vault' then
    if new.body is not null then delete from public.planner_history h where h.user_id = new.user_id and h.kind = 'journal' and not h.body ? 'sealed'; end if;
    return null;
  end if;
  if tg_op = 'INSERT' then return null; end if;
  if old.kind = 'journal' and old.body is not null and not old.body ? 'sealed' and exists (select 1 from public.planner_rows v where v.user_id = old.user_id and v.kind = 'vault' and v.body is not null) then return null; end if;
  if old.body is null or old.body is not distinct from new.body or old.kind in ('settings', 'attachments') then return null; end if;
  insert into public.planner_history (user_id, kind, id, body, edited_at) values (old.user_id, old.kind, old.id, old.body, old.edited_at);
  delete from public.planner_history h where h.user_id = old.user_id and h.kind = old.kind and h.id = old.id
    and (h.kept_at < now() - interval '90 days' or h.n < (select min(k.n) from (select x.n from public.planner_history x where x.user_id = old.user_id and x.kind = old.kind and x.id = old.id order by x.n desc limit 10) k));
  return null;
end $$;

drop trigger if exists planner_stamp on public.planner_rows;
create trigger planner_stamp before insert or update on public.planner_rows for each row execute function private.planner_stamp();
drop trigger if exists planner_keep on public.planner_rows;
create trigger planner_keep after insert or update on public.planner_rows for each row execute function private.planner_keep();

-- ————— who may do what —————
alter table public.planner_rows enable row level security;
alter table public.planner_history enable row level security;

revoke all on public.planner_rows, public.planner_history from anon, authenticated;
grant select, insert, update, delete on public.planner_rows, public.planner_history to authenticated;

drop policy if exists "own rows: read" on public.planner_rows;
drop policy if exists "own rows: add" on public.planner_rows;
drop policy if exists "own rows: change" on public.planner_rows;
drop policy if exists "own rows: remove" on public.planner_rows;
create policy "own rows: read"   on public.planner_rows for select to authenticated using ((select auth.uid()) = user_id);
create policy "own rows: add"    on public.planner_rows for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own rows: change" on public.planner_rows for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own rows: remove" on public.planner_rows for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "own history: read" on public.planner_history;
drop policy if exists "own history: add" on public.planner_history;
drop policy if exists "own history: change" on public.planner_history;
drop policy if exists "own history: remove" on public.planner_history;
create policy "own history: read"   on public.planner_history for select to authenticated using ((select auth.uid()) = user_id);
create policy "own history: add"    on public.planner_history for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own history: change" on public.planner_history for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own history: remove" on public.planner_history for delete to authenticated using ((select auth.uid()) = user_id);

-- ————— saving —————
-- Takes [{kind, id, body, edited_at, base}]. "base" is the number of the version the device has changed.
-- When the stored row is newer, nothing is overwritten: the row comes back as a conflict and the device merges.
-- Sending the same change twice is harmless.
create or replace function public.planner_push(rows jsonb) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  me uuid := auth.uid(); r jsonb; cur public.planner_rows; body jsonb; res jsonb := '[]'::jsonb; n bigint;
begin
  if me is null then raise exception 'sign in first' using errcode = '28000'; end if;
  if jsonb_typeof(rows) <> 'array' or jsonb_array_length(rows) > 500 then raise exception 'up to 500 rows at a time' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(me::text, 0));
  for r in select value from jsonb_array_elements(rows) loop
    body := nullif(r -> 'body', 'null'::jsonb);
    select * into cur from public.planner_rows p where p.user_id = me and p.kind = r ->> 'kind' and p.id = r ->> 'id';
    if found and cur.body is not distinct from body then
      res := res || jsonb_build_object('kind', cur.kind, 'id', cur.id, 'rev', cur.rev);
    elsif found and cur.rev <> coalesce((r ->> 'base')::bigint, 0) then
      res := res || jsonb_build_object('kind', cur.kind, 'id', cur.id, 'rev', cur.rev, 'conflict', true, 'body', cur.body, 'edited_at', cur.edited_at);
    else
      insert into public.planner_rows as p (user_id, kind, id, body, deleted, edited_at)
        values (me, r ->> 'kind', r ->> 'id', body, body is null, coalesce((r ->> 'edited_at')::timestamptz, now()))
        on conflict (user_id, kind, id) do update set body = excluded.body, deleted = excluded.deleted, edited_at = excluded.edited_at
        returning p.rev into n;
      res := res || jsonb_build_object('kind', r ->> 'kind', 'id', r ->> 'id', 'rev', n);
    end if;
  end loop;
  return res;
end $$;

-- Removes the account that asks for it; its rows and history go with it. Files are removed by the app first, through the Storage API.
create or replace function public.planner_delete_account() returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sign in first' using errcode = '28000'; end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke all on function public.planner_push(jsonb), public.planner_delete_account() from public, anon;
grant execute on function public.planner_push(jsonb), public.planner_delete_account() to authenticated;

-- ————— files: photos and voice notes —————
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('planner-files', 'planner-files', false, 26214400, array['image/*', 'audio/*', 'application/octet-stream'])
  on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- The first folder of a path is the id of its owner: <user id>/<file id>.
drop policy if exists "planner files: read" on storage.objects;
drop policy if exists "planner files: add" on storage.objects;
drop policy if exists "planner files: change" on storage.objects;
drop policy if exists "planner files: remove" on storage.objects;
create policy "planner files: read"   on storage.objects for select to authenticated using (bucket_id = 'planner-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "planner files: add"    on storage.objects for insert to authenticated with check (bucket_id = 'planner-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "planner files: change" on storage.objects for update to authenticated using (bucket_id = 'planner-files' and (storage.foldername(name))[1] = (select auth.uid())::text) with check (bucket_id = 'planner-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "planner files: remove" on storage.objects for delete to authenticated using (bucket_id = 'planner-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
