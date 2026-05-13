<?php
require_once 'config.php';
$data = json_decode(file_get_contents("php://input"));

if (isset($data->id)) {
    try {
        $stmt = $pdo->prepare("DELETE FROM taches WHERE id = :id");
        $stmt->execute(['id' => intval($data->id)]);
        echo json_encode(["success" => true]);
    } catch (Exception $e) {
        echo json_encode(["success" => false, "message" => $e->getMessage()]);
    }
} else {
    echo json_encode(["success" => false, "message" => "ID de la tâche manquant."]);
}
?>