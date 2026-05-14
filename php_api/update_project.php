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

            $projet = $pdo->prepare("SELECT p.titre, p.client_id, u.nom as client_nom, u.email as client_email FROM projets p JOIN utilisateurs u ON p.client_id = u.id WHERE p.id = :id");
            $projet->execute(['id' => $data->id]);
            $pInfo = $projet->fetch(PDO::FETCH_ASSOC);
            if ($pInfo) {
                if (isset($data->statut)) {
                    $msg = "Le projet « {$pInfo['titre']} » a changé de statut vers « {$data->statut} ».";
                    $notif = $pdo->prepare("INSERT INTO notifications (utilisateur_id, projet_id, type, message) VALUES (:uid, :pid, 'statut_change', :msg)");
                    $notif->execute(['uid' => $pInfo['client_id'], 'pid' => $data->id, 'msg' => $msg]);
                }
                if (isset($data->progression)) {
                    $msg = "Le projet « {$pInfo['titre']} » est maintenant à {$data->progression}% d'avancement.";
                    $notif = $pdo->prepare("INSERT INTO notifications (utilisateur_id, projet_id, type, message) VALUES (:uid, :pid, 'progression_change', :msg)");
                    $notif->execute(['uid' => $pInfo['client_id'], 'pid' => $data->id, 'msg' => $msg]);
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
