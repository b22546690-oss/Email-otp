# Email OTP API

A secure email OTP API powered by Supabase Auth and Supabase Edge Functions. Use it from PHP, Laravel, Node.js, or any backend.

## API

**Endpoint**

`https://xqdbuzbvwdurhcylpceg.supabase.co/functions/v1/email-otp`

Every request must include your private API key in the `x-api-key` header. Keep this key on your server; never expose it in browser JavaScript or a public mobile app.

### Send OTP

`POST` JSON body:

```json
{
  "action": "send",
  "email": "user@example.com",
  "create_user": true
}
```

- `create_user: true` allows first-time email registration (default).
- Set `create_user: false` to send only to an existing Supabase Auth user.
- Supabase Auth enforces OTP expiry and its built-in rate limits.

### Verify OTP

`POST` JSON body:

```json
{
  "action": "verify",
  "email": "user@example.com",
  "otp": "123456"
}
```

A successful response includes `success: true`, the verified user, and Supabase Auth session tokens. Store session tokens securely on your server if your app needs to maintain a Supabase session.

## PHP example

See [examples/php](examples/php).

## JavaScript server example

See [examples/node](examples/node).

## Setup

1. Configure SMTP in Supabase Dashboard → Authentication → SMTP Settings. The built-in email service is intended for testing and has delivery restrictions; use a custom SMTP provider for production.
2. In Supabase Dashboard → Authentication → Email, enable email OTP and set the OTP length to 6 digits.
3. Store the API key as a server-side environment variable named `EMAIL_OTP_API_KEY`.
4. Call the endpoint from your backend.

## Security

- API keys are stored as SHA-256 hashes in `public.email_otp_api_keys`; the raw key is not stored in the database.
- A narrowly scoped `SECURITY DEFINER` database function validates the hash; the raw key is never exposed to the database.
- The public API function checks the API key before sending or verifying OTP.
- Do not commit secrets or put them in frontend code.
- Supabase Auth handles OTP expiry, one-time verification, and Auth rate limits.

## Response examples

Success sending:

```json
{ "success": true, "message": "OTP request accepted. Check your email." }
```

Success verifying:

```json
{
  "success": true,
  "message": "Email verified successfully.",
  "user": { "id": "uuid", "email": "user@example.com" },
  "access_token": "...",
  "refresh_token": "...",
  "token_type": "bearer",
  "expires_in": 3600
}
```

Errors return `success: false` and an `error` message.
