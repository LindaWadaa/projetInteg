<?php
require_once 'config.php';
$data = json_decode(file_get_contents("php://input"));

if (isset($data->projet_id) && isset($data->texte) && isset($data->envoye_par)) {
    try {
        $stmt = $pdo->prepare("INSERT INTO commentaires (projet_id, texte, envoye_par, date_commentaire) VALUES (:pid, :txt, :env, NOW())");
        $stmt->execute([
            'pid' => intval($data->projet_id),
            'txt' => trim($data->texte),
            'env' => $data->envoye_par
        ]);
        
        $newId = $pdo->lastInsertId();

        // Notifier les parties prenantes
        $projet = $pdo->prepare("SELECT p.titre, p.client_id FROM projets p WHERE p.id = :id");
        $projet->execute(['id' => $data->projet_id]);
        $pInfo = $projet->fetch(PDO::FETCH_ASSOC);

        if ($pInfo) {
            $senderName = $data->envoye_par === 'admin' ? 'Un administrateur' : 'Le client';
            $msg = "{$senderName} a commenté le projet « {$pInfo['titre']} » : « " . mb_substr(trim($data->texte), 0, 80) . " »";

            // Si l'admin a commenté, notifier le client
            if ($data->envoye_par === 'admin') {
                $notif = $pdo->prepare("INSERT INTO notifications (utilisateur_id, projet_id, type, message) VALUES (:uid, :pid, 'commentaire', :msg)");
                $notif->execute(['uid' => $pInfo['client_id'], 'pid' => $data->projet_id, 'msg' => $msg]);

                $clientEmail = $pdo->prepare("SELECT email FROM utilisateurs WHERE id = :id");
                $clientEmail->execute(['id' => $pInfo['client_id']]);
                $cEmail = $clientEmail->fetchColumn();
                if ($cEmail) {
                    $logDir = __DIR__ . '/mail_log';
                    if (!is_dir($logDir)) mkdir($logDir, 0777, true);
                    file_put_contents($logDir . '/email.log', "[" . date("Y-m-d H:i:s") . "] EMAIL_TO: {$cEmail} | SUJET: Nouveau commentaire - {$pInfo['titre']} | MESSAGE: {$msg}\n", FILE_APPEND);
                }
            } else {
                // Si le client a commenté, notifier tous les admins
                $admins = $pdo->query("SELECT id FROM utilisateurs WHERE role = 'admin'");
                foreach ($admins as $admin) {
                    $notif = $pdo->prepare("INSERT INTO notifications (utilisateur_id, projet_id, type, message) VALUES (:uid, :pid, 'commentaire', :msg)");
                    $notif->execute(['uid' => $admin['id'], 'pid' => $data->projet_id, 'msg' => $msg]);
                }
            }
        }

        echo json_encode([
            "success" => true,
            "comment" => [
                "id" => $newId,
                "text" => trim($data->texte),
                "sender" => $data->envoye_par,
                "date" => date("Y-m-d")
            ]
        ]);
    } catch(Exception $e) {
        echo json_encode(["success" => false, "message" => $e->getMessage()]);
    }
} else {
    echo json_encode(["success" => false, "message" => "Données incomplètes."]);
}
?>
