<?php
/**
 * Minimal PHP client for the Email OTP API.
 * Keep EMAIL_OTP_API_KEY in your server environment, never in browser code.
 */
const EMAIL_OTP_ENDPOINT = 'https://xqdbuzbvwdurhcylpceg.supabase.co/functions/v1/email-otp';

function emailOtpRequest(array $payload): array {
    $apiKey = getenv('EMAIL_OTP_API_KEY');
    if (!$apiKey) {
        throw new RuntimeException('EMAIL_OTP_API_KEY is not configured.');
    }

    $ch = curl_init(EMAIL_OTP_ENDPOINT);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => [
            'Content-Type: application/json',
            'x-api-key: ' . $apiKey,
        ],
        CURLOPT_POSTFIELDS => json_encode($payload, JSON_THROW_ON_ERROR),
        CURLOPT_TIMEOUT => 20,
    ]);

    $raw = curl_exec($ch);
    if ($raw === false) {
        $error = curl_error($ch);
        curl_close($ch);
        throw new RuntimeException('OTP API request failed: ' . $error);
    }
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    $result = json_decode($raw, true);
    if (!is_array($result)) {
        throw new RuntimeException('OTP API returned an invalid response.');
    }
    if ($status < 200 || $status >= 300 || empty($result['success'])) {
        throw new RuntimeException($result['error'] ?? 'OTP request failed.');
    }
    return $result;
}

function sendEmailOtp(string $email, bool $createUser = true): array {
    return emailOtpRequest([
        'action' => 'send',
        'email' => $email,
        'create_user' => $createUser,
    ]);
}

function verifyEmailOtp(string $email, string $otp): array {
    return emailOtpRequest([
        'action' => 'verify',
        'email' => $email,
        'otp' => $otp,
    ]);
}

// Example:
// $result = sendEmailOtp('user@example.com');
// $result = verifyEmailOtp('user@example.com', '123456');
