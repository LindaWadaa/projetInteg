<?php
// add_notification.php : Crée une notification pour un utilisateur
// Appelée par d'autres scripts PHP, ou directement depuis le frontend
require_once 'config.php';

$data = json_decode(file_get_contents("php://input"));

if (isset($data->utilisateur_id) && isset($data->message)) {
    $utilisateur_id = intval($data->utilisateur_id);
    $message = trim($data->message);
    $type = isset($data->type) ? trim($data->type) : 'info';
    $projet_id = isset($data->projet_id) ? intval($data->projet_id) : null;

    try {
        $stmt = $pdo->prepare("INSERT INTO notifications (utilisateur_id, projet_id, type, message) VALUES (:uid, :pid, :type, :msg)");
        $stmt->execute([
            'uid' => $utilisateur_id,
            'pid' => $projet_id,
            'type' => $type,
            'msg' => $message
        ]);

        // Simuler l'envoi d'email en écrivant dans un fichier log
        $logDir = __DIR__ . '/mail_log';
        if (!is_dir($logDir)) {
            mkdir($logDir, 0777, true);
        }
        $logEntry = "[" . date("Y-m-d H:i:s") . "] TO: user_id={$utilisateur_id} | TYPE: {$type} | MESSAGE: {$message}\n";
        file_put_contents($logDir . '/email.log', $logEntry, FILE_APPEND);

        echo json_encode(["success" => true, "id" => $pdo->lastInsertId()]);
    } catch (Exception $e) {
        echo json_encode(["success" => false, "message" => $e->getMessage()]);
    }
} else {
    echo json_encode(["success" => false, "message" => "Données incomplètes."]);
}
?>