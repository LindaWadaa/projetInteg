<?php
require_once 'send_email.php';

$result = sendEmailViaEmailJS(
    'wdaalinda424@gmail.com',
    'Linda',
    'Test depuis le serveur',
    'Ceci est un email de test.',
    ['status' => 'En cours']
);

echo json_encode([
    'success' => $result,
    'curl_enabled' => function_exists('curl_version'),
    'curl_version' => function_exists('curl_version') ? curl_version()['version'] : 'N/A',
    'config' => [
        'service_id' => EMAILJS_SERVICE_ID,
        'template_id' => EMAILJS_TEMPLATE_ID,
        'public_key' => substr(EMAILJS_PUBLIC_KEY, 0, 10) . '...',
    ]
]);
