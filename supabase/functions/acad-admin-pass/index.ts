// Admin-only: sets a new temporary password for a student, so the admin can send it on WhatsApp.
// Needed because password-reset emails depend on SMTP (not set up yet) and some students mistype their email.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });

function tempPass() {
  const a = "abcdefghjkmnpqrstuvwxyz", d = "23456789", r = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(r.slice(0, 5), (x) => a[x % a.length]).join("") + Array.from(r.slice(5), (x) => d[x % d.length]).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const caller = (await createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") || "" } } }).auth.getUser()).data.user;
  if (!caller) return json({ error: "login" }, 401);
  const { data: me } = await admin.from("acad_profiles").select("is_admin").eq("id", caller.id).maybeSingle();
  if (!me?.is_admin) return json({ error: "forbidden" }, 403);
  const { user_id } = await req.json().catch(() => ({}));
  if (!/^[0-9a-f-]{36}$/.test(user_id || "")) return json({ error: "bad request" }, 400);
  const password = tempPass();
  const { error } = await admin.auth.admin.updateUserById(user_id, { password });
  if (error) return json({ error: "failed" }, 400);
  return json({ ok: true, password });
});
