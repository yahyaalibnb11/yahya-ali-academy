/* ═══════════ YAHYA ALI ACADEMY · SETTINGS (edit these) ═══════════ */
window.ACADEMY = {
  /* Backend: "academy" section inside the ember-os Supabase project (acad_* tables). Move to its own project later by changing these two lines. */
  supabaseUrl: "https://dwfelduzybgtqbyuvlse.supabase.co",
  supabaseKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR3ZmVsZHV6eWJndHFieXV2bHNlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE4ODQwODEsImV4cCI6MjEwNzQ2MDA4MX0.LFQqwnvmsyHlEtoOOqkixkmVRGR1IPW43QX7KeHfdds",
  /* Bot protection (Cloudflare Turnstile) on login, signup and forgot password. Public site key; empty = off.
     The SECRET key never goes here: it lives in Supabase (Auth > Attack Protection, and Edge Functions > Secrets as TURNSTILE_SECRET). */
  turnstileSiteKey: "0x4AAAAAAGrOoWsTBoSMplsI",
  coursePrice: 5000,
  instagram: "https://www.instagram.com/yahyaalii.bnb/",

  /* Support WhatsApp: shown to students only after they submit a payment (Yahya, Nov 29). Empty values are hidden. */
  whatsapp: "923092336339",
  whatsappDisplay: "0309 2336339",
  email: "",

  /* Online gateway (Safepay / JazzCash / Easypaisa merchant). When set, students get a "Pay online" button
     and access unlocks automatically from the gateway webhook. Leave null to use manual verification only. */
  gateway: null,         // e.g. { name: "Safepay", checkoutFn: "safepay-checkout" }

  /* Manual payment accounts shown to students. Empty rows are hidden. */
  payments: {
    jazzcash: { "Account title": "ALI RAZA", "JazzCash number": "03009663779" },
    easypaisa: { "Account title": "ALI RAZA", "Easypaisa number": "03009663779" },
    sadapay: { "Account title": "ALI RAZA", "SadaPay number": "03009663779" },
  },
};
