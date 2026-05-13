<?php
require_once 'email_config.php';

function sendEmailViaEmailJS($toEmail, $toName, $subject, $message, $extraParams = []) {
    if (empty(EMAILJS_SERVICE_ID) || empty(EMAILJS_TEMPLATE_ID) || empty(EMAILJS_PUBLIC_KEY)) {
        return false;
    }

    $data = [
        'service_id' => EMAILJS_SERVICE_ID,
        'template_id' => EMAILJS_TEMPLATE_ID,
        'user_id' => EMAILJS_PUBLIC_KEY,
        'template_params' => array_merge([
            'to_email' => $toEmail,
            'to_name' => $toName,
            'subject' => $subject,
            'message' => $message,
        ], $extraParams)
    ];

    if (defined('EMAILJS_PRIVATE_KEY') && !empty(EMAILJS_PRIVATE_KEY)) {
        $data['accessToken'] = EMAILJS_PRIVATE_KEY;
    }

    $ch = curl_init('https://api.emailjs.com/api/v1.0/email/send');
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_POSTFIELDS => json_encode($data),
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 15,
        CURLOPT_SSL_VERIFYPEER => false,
    ]);

    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $error = curl_error($ch);
    curl_close($ch);

    if ($httpCode !== 200) {
        error_log("EmailJS error (HTTP $httpCode): " . ($response ?: $error));
    }

    return $httpCode === 200;
}
