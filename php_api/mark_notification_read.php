<?php
require_once 'config.php';
$data = json_decode(file_get_contents("php://input"));

if (isset($data->id)) {
    try {
        $stmt = $pdo->prepare("UPDATE notifications SET lu = 1 WHERE id = :id");
        $stmt->execute(['id' => intval($data->id)]);
        echo json_encode(["success" => true]);
    } catch (Exception $e) {
        echo json_encode(["success" => false, "message" => $e->getMessage()]);
    }
} elseif (isset($data->all) && $data->all === true && isset($data->utilisateur_id)) {
    try {
        $stmt = $pdo->prepare("UPDATE notifications SET lu = 1 WHERE utilisateur_id = :uid AND lu = 0");
        $stmt->execute(['uid' => intval($data->utilisateur_id)]);
        echo json_encode(["success" => true]);
    } catch (Exception $e) {
        echo json_encode(["success" => false, "message" => $e->getMessage()]);
    }
} else {
    echo json_encode(["success" => false, "message" => "ID manquant."]);
}
?>