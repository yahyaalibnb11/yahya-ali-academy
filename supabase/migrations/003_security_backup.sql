-- Dec 11 2026 (applied live as migrations acad_least_privilege_grants + acad_weekly_backup)
-- 1) Least privilege on top of RLS
revoke all on public.acad_profiles, public.acad_enrollments, public.acad_payments, public.acad_progress from anon;
revoke insert, update, delete, truncate on public.acad_profiles from authenticated;
revoke insert, update, delete, truncate on public.acad_enrollments from authenticated;
revoke update, delete, truncate on public.acad_payments from authenticated;
revoke truncate on public.acad_progress from authenticated;
revoke execute on function public.acad_is_admin() from anon, public;
grant execute on function public.acad_is_admin() to authenticated;

-- 2) Weekly backup to R2 (no secrets/video keys included). Secret generated in DB, never in repo.
insert into academy_private.settings (k, v) values ('backup_secret', encode(extensions.gen_random_bytes(24), 'hex')) on conflict (k) do nothing;
-- acad_svc_backup(): see live definition (jsonb of users, acad_* tables, active_device, access_log, ip_geo); service_role only.
-- cron: select cron.schedule('acad-weekly-backup', '0 22 * * 0', <net.http_post to functions/v1/acad-backup with x-backup-secret from settings>);
