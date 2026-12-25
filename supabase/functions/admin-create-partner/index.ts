import { createClient } from "npm:@supabase/supabase-js@2.57.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function makeTemporaryPassword() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$";
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return json({ error: "Server configuration missing" }, 500);

  const authorization = req.headers.get("Authorization") ?? "";
  if (!authorization.startsWith("Bearer ")) return json({ error: "Sign in as an administrator" }, 401);

  const adminClient = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const token = authorization.slice("Bearer ".length);
  const { data: authData, error: authError } = await adminClient.auth.getUser(token);
  if (authError || !authData.user || authData.user.app_metadata?.role !== "admin") {
    return json({ error: "Administrator access required" }, 403);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }

  const businessName = String(body.business_name ?? "").trim();
  const ownerEmail = String(body.owner_email ?? "").trim().toLowerCase();
  const stampMode = body.stamp_mode;
  const stampPoints = Number(body.stamp_points);

  if (businessName.length < 2 || businessName.length > 120) {
    return json({ error: "Business name must be 2–120 characters" }, 400);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerEmail) || ownerEmail.length > 254) {
    return json({ error: "A valid owner email is required" }, 400);
  }
  if (stampMode !== "visit" && stampMode !== "purchase") {
    return json({ error: "Stamp mode must be visit or purchase" }, 400);
  }
  if (!Number.isInteger(stampPoints) || stampPoints < 100 || stampPoints > 1000 || stampPoints % 100 !== 0) {
    return json({ error: "Stamp points must be from 100 to 1,000 in steps of 100" }, 400);
  }

  const temporaryPassword = makeTemporaryPassword();
  const { data: created, error: createError } = await adminClient.auth.admin.createUser({
    email: ownerEmail,
    password: temporaryPassword,
    email_confirm: true,
    app_metadata: { role: "partner" },
    user_metadata: { full_name: businessName },
  });

  if (createError || !created.user) {
    return json({ error: createError?.message ?? "Could not create partner account" }, 400);
  }

  const { data: partner, error: partnerError } = await adminClient
    .from("partners")
    .insert({
      owner_user_id: created.user.id,
      business_name: businessName,
      owner_email: ownerEmail,
      stamp_mode: stampMode,
      stamp_points: stampPoints,
    })
    .select("id, business_name, owner_email, stamp_mode, stamp_points")
    .single();

  if (partnerError || !partner) {
    await adminClient.auth.admin.deleteUser(created.user.id);
    return json({ error: partnerError?.message ?? "Could not save partner record" }, 400);
  }

  // The temporary password is returned only once. The admin must hand it to the owner securely.
  return json({
    partner,
    owner_user_id: created.user.id,
    temporary_password: temporaryPassword,
    password_notice: "Show this password once and deliver it securely to the business owner.",
  }, 201);
});
