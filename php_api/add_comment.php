<?php
require_once 'config.php';
require_once 'send_email.php';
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

        $projet = $pdo->prepare("SELECT p.titre, p.client_id, u.nom as client_nom, u.email as client_email FROM projets p JOIN utilisateurs u ON p.client_id = u.id WHERE p.id = :id");
        $projet->execute(['id' => $data->projet_id]);
        $pInfo = $projet->fetch(PDO::FETCH_ASSOC);
        if ($pInfo) {
            $senderName = $data->envoye_par === 'admin' ? 'Un administrateur' : 'Le client';
            $msg = "{$senderName} a commenté le projet « {$pInfo['titre']} ».";
            if ($data->envoye_par === 'admin') {
                $notif = $pdo->prepare("INSERT INTO notifications (utilisateur_id, projet_id, type, message) VALUES (:uid, :pid, 'commentaire', :msg)");
                $notif->execute(['uid' => $pInfo['client_id'], 'pid' => $data->projet_id, 'msg' => $msg]);
                sendEmailViaEmailJS($pInfo['client_email'], $pInfo['client_nom'], "Nouveau commentaire - {$pInfo['titre']}", $msg);
            } else {
                $admins = $pdo->query("SELECT id, nom, email FROM utilisateurs WHERE role = 'admin'");
                foreach ($admins as $admin) {
                    $notif = $pdo->prepare("INSERT INTO notifications (utilisateur_id, projet_id, type, message) VALUES (:uid, :pid, 'commentaire', :msg)");
                    $notif->execute(['uid' => $admin['id'], 'pid' => $data->projet_id, 'msg' => $msg]);
                    sendEmailViaEmailJS($admin['email'], $admin['nom'], "Nouveau commentaire - {$pInfo['titre']}", $msg);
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
