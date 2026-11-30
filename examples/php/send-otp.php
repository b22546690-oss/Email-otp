<?php
require __DIR__ . '/EmailOtp.php';
header('Content-Type: application/json; charset=utf-8');

try {
    $email = filter_input(INPUT_POST, 'email', FILTER_VALIDATE_EMAIL);
    if (!$email) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'A valid email is required.']);
        exit;
    }
    echo json_encode(sendEmailOtp($email));
} catch (Throwable $e) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
