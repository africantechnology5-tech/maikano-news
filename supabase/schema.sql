create extension if not exists pg_cron;
create table if not exists public.articles (
 id uuid primary key default gen_random_uuid(),
 slug text not null unique,
 headline text not null,
 category text not null,
 country text,
 summary text not null,
 body text not null,
 author text not null default 'MAIKANO NEWS Desk',
 source_url text,
 image_url text,
 status text not null default 'draft' check(status in ('draft','published','scheduled')),
 is_breaking boolean not null default false,
 published_at timestamptz,
 scheduled_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.articles add column if not exists is_breaking boolean not null default false;
alter table public.articles add column if not exists scheduled_at timestamptz;
alter table public.articles drop constraint if exists articles_status_check;
alter table public.articles add constraint articles_status_check check(status in ('draft','published','scheduled'));
alter table public.articles enable row level security;
drop policy if exists "Public read published" on public.articles;
drop policy if exists "Editors read all" on public.articles;
drop policy if exists "Editors insert" on public.articles;
drop policy if exists "Editors update" on public.articles;
drop policy if exists "Editors delete" on public.articles;
create policy "Public read published" on public.articles for select to anon, authenticated using(status='published');
create policy "Editors read all" on public.articles for select to authenticated using((auth.jwt()->'app_metadata'->>'role')='editor');
create policy "Editors insert" on public.articles for insert to authenticated with check((auth.jwt()->'app_metadata'->>'role')='editor');
create policy "Editors update" on public.articles for update to authenticated using((auth.jwt()->'app_metadata'->>'role')='editor') with check((auth.jwt()->'app_metadata'->>'role')='editor');
create policy "Editors delete" on public.articles for delete to authenticated using((auth.jwt()->'app_metadata'->>'role')='editor');
grant select on public.articles to anon, authenticated;
grant insert, update, delete on public.articles to authenticated;
create index if not exists articles_published_at_idx on public.articles(published_at desc) where status='published';
create index if not exists articles_breaking_published_idx on public.articles(published_at desc) where status='published' and is_breaking=true;
create index if not exists articles_scheduled_at_idx on public.articles(scheduled_at) where status='scheduled';

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create or replace function private.publish_scheduled_articles()
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare changed_count integer;
begin
 update public.articles
 set status='published', published_at=scheduled_at, scheduled_at=null, updated_at=now()
 where status='scheduled' and scheduled_at is not null and scheduled_at<=now();
 get diagnostics changed_count = row_count;
 return changed_count;
end;
$$;
revoke all on function private.publish_scheduled_articles() from public, anon, authenticated;
do $$
begin
 if exists(select 1 from cron.job where jobname='maikano-publish-scheduled-articles') then
  perform cron.unschedule('maikano-publish-scheduled-articles');
 end if;
end $$;
select cron.schedule('maikano-publish-scheduled-articles','* * * * *',$job$select private.publish_scheduled_articles();$job$);
