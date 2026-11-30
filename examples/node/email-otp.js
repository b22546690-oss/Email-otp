const ENDPOINT = 'https://xqdbuzbvwdurhcylpceg.supabase.co/functions/v1/email-otp';

async function emailOtp(payload) {
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.EMAIL_OTP_API_KEY,
    },
    body: JSON.stringify(payload),
  });
  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.error || 'OTP request failed');
  }
  return result;
}

export const sendEmailOtp = (email, createUser = true) =>
  emailOtp({ action: 'send', email, create_user: createUser });

export const verifyEmailOtp = (email, otp) =>
  emailOtp({ action: 'verify', email, otp });

// Example:
// await sendEmailOtp('user@example.com');
// const verified = await verifyEmailOtp('user@example.com', '123456');
