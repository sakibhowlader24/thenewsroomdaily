-- Supabase hardening for The Newsroom Daily. OWNER REVIEW REQUIRED.
--
-- This file is documentation, not a migration. Nothing here has been run.
-- Read each section, run the audit queries first, and only then decide.
-- Run it in the Supabase SQL editor for the production project, one section
-- at a time, during a quiet period. Every statement is idempotent and
-- non-destructive: no table, row or policy is dropped or altered.
--
-- Why: the public site reads articles with the anon/publishable key, and
-- prerendering reads the same way at build time. Safety therefore depends
-- entirely on Row Level Security. That could not be verified from outside
-- the project, so section 1 is an audit the owner must run and eyeball.

-- =====================================================================
-- Section 1: RLS audit (read only, run this first)
-- =====================================================================

-- 1a. Is RLS enabled on every public table? Every row should say true.
select schemaname, tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;

-- 1b. What policies exist? For each table check who can do what.
-- Expected shape for this site:
--   articles: anon SELECT only for published or due-scheduled, non-deleted
--     rows (or all rows readable but drafts filtered in app code, which is
--     weaker: draft text would be readable by anyone with the public key).
--     INSERT/UPDATE/DELETE only for authenticated admin users.
--   newsletter_subscribers: anon INSERT only, no anon SELECT.
--   article_feedback, article_corrections: anon INSERT only.
--   site_settings: anon SELECT, authenticated write.
--   storage.objects (cover images bucket): public SELECT, authenticated write.
select schemaname, tablename, policyname, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
order by tablename, policyname;

-- 1c. Which SECURITY DEFINER functions exist, and can anon call them?
-- The site uses increment_article_views, list_newsletter_subscribers,
-- article_feedback_counts, list_article_corrections and
-- review_article_correction. The list/review functions must check the
-- caller is the admin inside the function body, because SECURITY DEFINER
-- bypasses RLS. Read each function body before trusting it.
select p.proname as function_name,
       p.prosecdef as security_definer,
       pg_get_function_identity_arguments(p.oid) as arguments
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
order by p.proname;

-- 1d. Storage buckets: which are public?
select id, name, public, file_size_limit, allowed_mime_types
from storage.buckets
order by name;

-- 1e. Table sizes, to watch the free plan database quota (500 MB).
select relname as table_name,
       pg_size_pretty(pg_total_relation_size(relid)) as total_size
from pg_catalog.pg_statio_user_tables
order by pg_total_relation_size(relid) desc;

-- =====================================================================
-- Section 2: indexes (safe to run after the audit)
-- =====================================================================
-- These match the public read patterns: published list newest first,
-- category lists, slug lookup, and soft-delete filtering. Creating an
-- index locks writes briefly; on a table this small it is near instant.

create index if not exists articles_status_published_idx
  on public.articles (status, published_at desc);

create index if not exists articles_category_published_idx
  on public.articles (category, published_at desc);

create index if not exists articles_slug_idx
  on public.articles (slug);

create index if not exists articles_live_published_idx
  on public.articles (published_at desc)
  where deleted_at is null;

-- =====================================================================
-- Section 3: suggested policy tightening (DO NOT run blindly)
-- =====================================================================
-- Only if the section 1 audit shows anon can read drafts or deleted rows.
-- Compare with the existing policy names first; adding a second permissive
-- SELECT policy does not restrict anything, because permissive policies
-- are combined with OR. The loose policy would have to be dropped by name
-- in the same session, which is why this stays a reviewed, manual step.
--
-- Example of the target shape for public article reads:
--
--   create policy "public can read live articles"
--     on public.articles for select
--     to anon, authenticated
--     using (
--       deleted_at is null
--       and (
--         status = 'published'
--         or (status = 'scheduled' and scheduled_at <= now())
--       )
--     );
--
-- Note: the admin panel reads drafts and trashed rows while signed in, so
-- authenticated admin reads need their own policy, for example restricted
-- to the admin email claim. Test in a transaction and roll back if the
-- admin panel or the public site loses access.
--
-- Backup note: the free plan has no point-in-time recovery. A cheap safety
-- net is a monthly manual export (Supabase dashboard, Table Editor, export
-- CSV for articles and site_settings) kept outside Supabase, plus the
-- prerendered HTML in each Vercel deployment, which contains the full text
-- of every published article at build time.
