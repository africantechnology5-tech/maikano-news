create table if not exists public.articles (id uuid primary key default gen_random_uuid(),slug text not null unique,headline text not null,category text not null,country text,summary text not null,body text not null,author text not null default 'MAIKANO NEWS Desk',source_url text,image_url text,status text not null default 'draft' check(status in ('draft','published')),published_at timestamptz,created_at timestamptz not null default now(),updated_at timestamptz not null default now());
alter table public.articles enable row level security;
create policy "Public read published" on public.articles for select using(status='published');
create policy "Editors read all" on public.articles for select to authenticated using((auth.jwt()->'app_metadata'->>'role')='editor');
create policy "Editors insert" on public.articles for insert to authenticated with check((auth.jwt()->'app_metadata'->>'role')='editor');
create policy "Editors update" on public.articles for update to authenticated using((auth.jwt()->'app_metadata'->>'role')='editor') with check((auth.jwt()->'app_metadata'->>'role')='editor');
create policy "Editors delete" on public.articles for delete to authenticated using((auth.jwt()->'app_metadata'->>'role')='editor');
create index if not exists articles_published_at_idx on public.articles(published_at desc) where status='published';