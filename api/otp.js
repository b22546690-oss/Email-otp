const OTP_ENDPOINT = "https://xqdbuzbvwdurhcylpceg.supabase.co/functions/v1/email-otp";
const ALLOWED_ORIGIN = "https://email-otp-mu.vercel.app";
const attempts = new Map();

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}

export default {
  async fetch(request) {
    if (request.method !== "POST") return json({ success: false, error: "POST only." }, 405);

    const origin = request.headers.get("origin");
    if (origin && origin !== ALLOWED_ORIGIN) return json({ success: false, error: "Origin not allowed." }, 403);

    const apiKey = process.env.EMAIL_OTP_API_KEY;
    if (!apiKey) return json({ success: false, error: "Server API key is not configured." }, 500);

    const ip = (request.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim();
    const now = Date.now();
    const record = attempts.get(ip) || { count: 0, resetAt: now + 10 * 60 * 1000 };
    if (now > record.resetAt) { record.count = 0; record.resetAt = now + 10 * 60 * 1000; }
    if (record.count >= 10) return json({ success: false, error: "Too many requests. Try again in 10 minutes." }, 429);
    record.count += 1;
    attempts.set(ip, record);

    let body;
    try { body = await request.json(); } catch { return json({ success: false, error: "Invalid JSON." }, 400); }

    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email) || email.length > 254) {
      return json({ success: false, error: "Enter a valid email address." }, 400);
    }

    let payload;
    if (body.action === "send") {
      payload = { action: "send", email, create_user: true };
    } else if (body.action === "verify") {
      const otp = typeof body.otp === "string" ? body.otp.trim() : "";
      if (!/^\\d{6}$/.test(otp)) return json({ success: false, error: "OTP must be exactly 6 digits." }, 400);
      payload = { action: "verify", email, otp };
    } else {
      return json({ success: false, error: "Invalid action." }, 400);
    }

    try {
      const upstream = await fetch(OTP_ENDPOINT, {
        method: "POST",
        headers: { "content-type": "application/json", "x-api-key": apiKey },
        body: JSON.stringify(payload)
      });
      const result = await upstream.json().catch(() => ({}));
      // Never send access or refresh tokens to this public demo page.
      return json({
        success: result.success === true,
        message: result.message || (result.success ? "Success." : undefined),
        user: result.user || undefined,
        error: result.error || undefined
      }, upstream.status);
    } catch {
      return json({ success: false, error: "Could not connect to the OTP service. Please try again." }, 502);
    }
  }
};
