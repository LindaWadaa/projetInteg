<?php
require_once 'config.php';
$data = json_decode(file_get_contents("php://input"));

if (isset($data->id)) {
    try {
        $updates = [];
        $params = ['id' => $data->id];
        
        if (isset($data->progression)) {
            $updates[] = "progression = :progression";
            $params['progression'] = intval($data->progression);
        }
        if (isset($data->statut)) {
            $updates[] = "statut = :statut";
            $params['statut'] = trim($data->statut);
        }
        
        if (count($updates) > 0) {
            $sql = "UPDATE projets SET " . implode(", ", $updates) . " WHERE id = :id";
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);

            // Si le statut a changé, créer une notification
            if (isset($data->statut)) {
                $projet = $pdo->prepare("SELECT p.titre, p.client_id FROM projets p WHERE p.id = :id");
                $projet->execute(['id' => $data->id]);
                $pInfo = $projet->fetch(PDO::FETCH_ASSOC);

                if ($pInfo) {
                    $msg = "Le projet « {$pInfo['titre']} » a changé de statut vers « {$data->statut} ».";
                    // Notifier le client
                    $notif = $pdo->prepare("INSERT INTO notifications (utilisateur_id, projet_id, type, message) VALUES (:uid, :pid, 'statut_change', :msg)");
                    $notif->execute(['uid' => $pInfo['client_id'], 'pid' => $data->id, 'msg' => $msg]);

                    // Log email
                    $logDir = __DIR__ . '/mail_log';
                    if (!is_dir($logDir)) mkdir($logDir, 0777, true);
                    $clientEmail = $pdo->prepare("SELECT email FROM utilisateurs WHERE id = :id");
                    $clientEmail->execute(['id' => $pInfo['client_id']]);
                    $cEmail = $clientEmail->fetchColumn();
                    if ($cEmail) {
                        file_put_contents($logDir . '/email.log', "[" . date("Y-m-d H:i:s") . "] EMAIL_TO: {$cEmail} | SUJET: Statut changé - {$pInfo['titre']} | MESSAGE: {$msg}\n", FILE_APPEND);
                    }
                }
            }
        }

        echo json_encode(["success" => true]);
    } catch(Exception $e) {
        echo json_encode(["success" => false, "message" => $e->getMessage()]);
    }
} else {
    echo json_encode(["success" => false, "message" => "ID du projet manquant."]);
}
?>
