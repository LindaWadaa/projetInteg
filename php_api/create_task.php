<?php
require_once 'config.php';
$data = json_decode(file_get_contents("php://input"));

if (isset($data->projet_id) && isset($data->titre)) {
    try {
        $stmt = $pdo->prepare("INSERT INTO taches (projet_id, titre, completed) VALUES (:pid, :titre, 0)");
        $stmt->execute([
            'pid' => intval($data->projet_id),
            'titre' => trim($data->titre)
        ]);

        $newId = $pdo->lastInsertId();
        echo json_encode([
            "success" => true,
            "task" => [
                "id" => $newId,
                "projet_id" => intval($data->projet_id),
                "titre" => trim($data->titre),
                "completed" => false
            ]
        ]);
    } catch (Exception $e) {
        echo json_encode(["success" => false, "message" => $e->getMessage()]);
    }
} else {
    echo json_encode(["success" => false, "message" => "Données incomplètes."]);
}
?>