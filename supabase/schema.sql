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


create table if not exists public.article_views (
 id bigint generated always as identity primary key,
 article_id uuid not null references public.articles(id) on delete cascade,
 visitor_id uuid not null,
 viewed_on date not null default (now() at time zone 'utc')::date,
 created_at timestamptz not null default now(),
 constraint article_views_one_per_day unique(article_id, visitor_id, viewed_on)
);
alter table public.article_views enable row level security;
drop policy if exists "Public record published article views" on public.article_views;
drop policy if exists "Editors read article views" on public.article_views;
create policy "Public record published article views" on public.article_views for insert to anon, authenticated
 with check (exists(select 1 from public.articles a where a.id=article_id and a.status='published'));
create policy "Editors read article views" on public.article_views for select to authenticated
 using ((auth.jwt()->'app_metadata'->>'role')='editor');
grant insert on public.article_views to anon, authenticated;
grant select on public.article_views to authenticated;
grant usage, select on sequence public.article_views_id_seq to anon, authenticated;
create index if not exists article_views_article_day_idx on public.article_views(article_id, viewed_on desc);


create table if not exists public.article_comments (
 id uuid primary key default gen_random_uuid(),
 article_id uuid not null references public.articles(id) on delete cascade,
 author_name text not null check (char_length(btrim(author_name)) between 2 and 40),
 body text not null check (char_length(btrim(body)) between 3 and 1000),
 status text not null default 'pending' check (status in ('pending','approved','rejected')),
 created_at timestamptz not null default now()
);
alter table public.article_comments enable row level security;
drop policy if exists "Public read approved comments" on public.article_comments;
drop policy if exists "Public submit pending comments" on public.article_comments;
drop policy if exists "Editors read all comments" on public.article_comments;
drop policy if exists "Editors update comments" on public.article_comments;
drop policy if exists "Editors delete comments" on public.article_comments;
create policy "Public read approved comments" on public.article_comments for select to anon, authenticated
 using (status='approved' and exists(select 1 from public.articles a where a.id=article_id and a.status='published'));
create policy "Public submit pending comments" on public.article_comments for insert to anon, authenticated
 with check (status='pending' and char_length(btrim(author_name)) between 2 and 40 and char_length(btrim(body)) between 3 and 1000
 and exists(select 1 from public.articles a where a.id=article_id and a.status='published'));
create policy "Editors read all comments" on public.article_comments for select to authenticated using ((auth.jwt()->'app_metadata'->>'role')='editor');
create policy "Editors update comments" on public.article_comments for update to authenticated using ((auth.jwt()->'app_metadata'->>'role')='editor')
 with check ((auth.jwt()->'app_metadata'->>'role')='editor' and status in ('pending','approved','rejected'));
create policy "Editors delete comments" on public.article_comments for delete to authenticated using ((auth.jwt()->'app_metadata'->>'role')='editor');
grant select, insert on public.article_comments to anon, authenticated;
grant update, delete on public.article_comments to authenticated;
create index if not exists article_comments_article_status_created_idx on public.article_comments(article_id,status,created_at desc);


-- Newsletter sign-up collection. Delivery and confirmation are intentionally handled separately.


-- Newsletter double opt-in. Raw confirmation and unsubscribe tokens are never stored.
create table if not exists public.newsletter_signups (
 id uuid primary key default gen_random_uuid(),
 email text not null check (char_length(email) between 6 and 254 and email = lower(btrim(email)) and email ~ '^[A-Za-z0-9.!#$%&''*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(\\.[A-Za-z0-9-]+)+$'),
 status text not null default 'pending' check (status in ('pending','active','unsubscribed')),
 consent boolean not null default false check (consent = true),
 consent_at timestamptz not null default now(),
 confirmation_token_hash text,
 confirmation_expires_at timestamptz,
 confirmed_at timestamptz,
 unsubscribe_token_hash text,
 unsubscribed_at timestamptz,
 created_at timestamptz not null default now()
);
create unique index if not exists newsletter_signups_email_unique on public.newsletter_signups(email);
create unique index if not exists newsletter_confirmation_token_unique on public.newsletter_signups(confirmation_token_hash) where confirmation_token_hash is not null;
create unique index if not exists newsletter_unsubscribe_token_unique on public.newsletter_signups(unsubscribe_token_hash) where unsubscribe_token_hash is not null;
create index if not exists newsletter_signups_created_at_idx on public.newsletter_signups(created_at desc);
create table if not exists public.newsletter_request_limits (
 key_hash text primary key,
 window_started_at timestamptz not null default now(),
 request_count integer not null default 1 check(request_count between 1 and 20)
);
alter table public.newsletter_signups enable row level security;
alter table public.newsletter_request_limits enable row level security;
revoke all on public.newsletter_request_limits from anon, authenticated;
drop policy if exists "Public submit newsletter signups" on public.newsletter_signups;
drop policy if exists "Editors read newsletter signups" on public.newsletter_signups;
drop policy if exists "Editors delete newsletter signups" on public.newsletter_signups;
create policy "Editors read newsletter signups" on public.newsletter_signups for select to authenticated using ((auth.jwt()->'app_metadata'->>'role')='editor');
create policy "Editors delete newsletter signups" on public.newsletter_signups for delete to authenticated using ((auth.jwt()->'app_metadata'->>'role')='editor');
revoke insert, update on public.newsletter_signups from anon, authenticated;
grant select, delete on public.newsletter_signups to authenticated;
