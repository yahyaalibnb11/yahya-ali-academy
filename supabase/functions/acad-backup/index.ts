// Weekly backup: dumps course data (acad_svc_backup) as gzipped JSON to R2 backups/.
// Called by pg_cron with header x-backup-secret (value lives only in academy_private.settings).
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { AwsClient } from "npm:aws4fetch@1.0.20";
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const get = async (k: string) => String((await admin.rpc("acad_svc_setting", { p_k: k })).data || "");
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const secret = await get("backup_secret");
  if (!secret || req.headers.get("x-backup-secret") !== secret) return json({ error: "forbidden" }, 403);
  const { data, error } = await admin.rpc("acad_svc_backup");
  if (error) return json({ error: error.message }, 500);
  const [ep, bucket, id, sec] = await Promise.all(["r2_endpoint", "r2_bucket", "r2_key_id", "r2_secret"].map(get));
  const r2 = new AwsClient({ accessKeyId: id, secretAccessKey: sec, service: "s3", region: "auto" });
  const body = new Uint8Array(await new Response(new Blob([JSON.stringify(data)]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer());
  const day = new Date().toISOString().slice(0, 10);
  const rnd = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
  const key = `backups/academy-${day}-${rnd}.json.gz`;
  const r = await r2.fetch(`${ep.replace(/\/$/, "")}/${bucket}/${key}`, { method: "PUT", body, headers: { "Content-Type": "application/gzip" } });
  if (!r.ok) return json({ error: "r2 " + r.status }, 502);
  const d = data as Record<string, unknown[]>;
  return json({ ok: true, key, bytes: body.length, students: d.acad_profiles?.length, payments: d.acad_payments?.length });
});
