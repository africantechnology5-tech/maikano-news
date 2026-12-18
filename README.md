# MAIKANO NEWS
Europe-first English-language news website prototype.

## Secure newsroom CMS setup
The CMS uses Supabase Auth, PostgreSQL and Row Level Security. It does not use a service-role key in browser code.

1. Create a Supabase project.
2. Run `supabase/schema.sql` in Supabase SQL Editor.
3. Create your editor user in Supabase Authentication.
4. Grant editor role using SQL (replace the UUID):

```sql
update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"editor"}'::jsonb where id = 'YOUR-USER-UUID';
```
5. Copy Project URL and publishable/anon key from Project Settings → API into `supabase-config.js`. Never use the service_role/secret key.
6. Open `admin.html`, sign in, create drafts and publish.

RLS allows public reads only for published stories and CRUD only to authenticated users whose JWT app_metadata role is editor. Homepage is not yet connected to the articles table; that is the next integration step. Verify reporting and image rights before publishing.