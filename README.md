# MAIKANO NEWS
Europe-first English-language news website.

## Newsroom CMS and publishing
The CMS uses Supabase Auth, PostgreSQL and Row Level Security. Never put a Supabase service-role/secret key in browser code.

1. Run `supabase/schema.sql` in the Supabase SQL Editor.
2. Create an editor user in Supabase Authentication.
3. Grant the editor role to that user's UUID:
   ```sql
   update auth.users
   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"editor"}'::jsonb
   where id = 'YOUR-USER-UUID';
   ```
4. Keep the public project URL and publishable/anon key in `supabase-config.js`.
5. Open `admin.html`, sign in, create a story and publish it.

RLS exposes published stories to public visitors and reserves editing for authenticated users with the editor app_metadata role.

## SEO article pages
GitHub Actions fetches published articles through the Supabase Data API using the public key and RLS. It generates a separate static HTML page for every published article under `/articles/<slug>/`, adds NewsArticle structured data, and rebuilds `sitemap.xml`. A scheduled workflow runs every 15 minutes, so a newly published story should appear in the static article pages after the next successful deployment. A push to `main` also triggers deployment.

The article pages are generated at build time; the public homepage still uses Supabase for its live feed. If the scheduled deployment fails, inspect the GitHub Actions logs. Do not use a service-role key for this workflow.

## Editorial safeguards
Demo cards are illustrative placeholders, not real reporting. Verify facts, source links, image rights, dates and author attribution before publishing.