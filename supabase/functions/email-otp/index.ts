import "jsr:@supabase/functions-js/edge-runtime.d.ts";
const cors = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type, x-api-key","Access-Control-Allow-Methods":"POST, OPTIONS"};
const reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), {status, headers:{...cors,"Content-Type":"application/json"}});
async function hash(value: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2,"0")).join("");
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok",{headers:cors});
  if (req.method !== "POST") return reply({success:false,error:"Use POST."},405);
  const base = Deno.env.get("SUPABASE_URL");
  const anon = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  if (!base || !anon) return reply({success:false,error:"Server environment is not configured."},500);
  const key = req.headers.get("x-api-key") ?? "";
  if (!key.startsWith("eotp_")) return reply({success:false,error:"Missing or invalid API key."},401);
  try {
    const digest = await hash(key);
    const check = await fetch(base + "/rest/v1/rpc/validate_email_otp_api_key",{method:"POST",headers:{"Content-Type":"application/json",apikey:anon,Authorization:"Bearer " + anon},body:JSON.stringify({p_key_hash:digest})});
    if (!check.ok) return reply({success:false,error:"API key check unavailable."},503);
    if (await check.json() !== true) return reply({success:false,error:"Invalid or revoked API key."},401);
  } catch { return reply({success:false,error:"API key validation failed."},503); }
  let body: Record<string,unknown>;
  try { body = await req.json(); } catch { return reply({success:false,error:"Invalid JSON."},400); }
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!email || !email.includes("@") || !email.includes(".") || email.length > 254) return reply({success:false,error:"A valid email address is required."},400);
  const authHeaders = {"Content-Type":"application/json",apikey:anon,Authorization:"Bearer " + anon};
  try {
    if (body.action === "send") {
      const sent = await fetch(base + "/auth/v1/otp",{method:"POST",headers:authHeaders,body:JSON.stringify({email,create_user:body.create_user !== false})});
      const result = await sent.json().catch(()=>({}));
      if (!sent.ok) return reply({success:false,error:result.msg ?? result.message ?? result.error_description ?? "Unable to send OTP.",code:result.code},sent.status);
      return reply({success:true,message:"OTP request accepted. Check your email."});
    }
    if (body.action === "verify") {
      const otp = typeof body.otp === "string" ? body.otp.trim() : "";
      if (otp.length !== 6 || !Array.from(otp).every(c => c >= "0" && c <= "9")) return reply({success:false,error:"OTP must be a 6-digit code."},400);
      const verified = await fetch(base + "/auth/v1/verify",{method:"POST",headers:authHeaders,body:JSON.stringify({email,token:otp,type:"email"})});
      const result = await verified.json().catch(()=>({}));
      if (!verified.ok) return reply({success:false,error:result.msg ?? result.message ?? result.error_description ?? "Invalid or expired OTP.",code:result.code},verified.status);
      return reply({success:true,message:"Email verified successfully.",user:result.user ? {id:result.user.id,email:result.user.email}:null,access_token:result.access_token,refresh_token:result.refresh_token,token_type:result.token_type,expires_in:result.expires_in});
    }
    return reply({success:false,error:"Invalid action. Use send or verify."},400);
  } catch { return reply({success:false,error:"Network error contacting Supabase Auth."},502); }
});
