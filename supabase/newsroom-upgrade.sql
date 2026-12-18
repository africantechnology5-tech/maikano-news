-- MAIKANO NEWS newsroom upgrade: run once in Supabase SQL Editor.
alter table public.articles add column if not exists is_breaking boolean not null default false;
create index if not exists articles_breaking_published_idx on public.articles(published_at desc) where status='published' and is_breaking=true;
