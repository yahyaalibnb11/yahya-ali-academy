-- Watch history: device label on access_log, IP -> city cache, admin RPCs (applied 2026-11-29 as acad_watch_history)
alter table academy_private.access_log add column if not exists label text;
create index if not exists access_log_user_at on academy_private.access_log (user_id, at desc);
create table if not exists academy_private.ip_geo (ip text primary key, city text, region text, country text, looked_at timestamptz default now());
-- functions: acad_svc_log2, acad_svc_geo_todo, acad_svc_geo_put (service_role only), acad_admin_watch, acad_admin_watch_summary (admin-checked)
-- full definitions live in the database (see migration acad_watch_history in Supabase).
