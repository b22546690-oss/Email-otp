<?php
require __DIR__ . '/EmailOtp.php';
header('Content-Type: application/json; charset=utf-8');

try {
    $email = filter_input(INPUT_POST, 'email', FILTER_VALIDATE_EMAIL);
    $otp = isset($_POST['otp']) ? trim($_POST['otp']) : '';
    if (!$email || !preg_match('/^\d{6}$/', $otp)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Valid email and 6-digit OTP are required.']);
        exit;
    }
    echo json_encode(verifyEmailOtp($email, $otp));
} catch (Throwable $e) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
