<?php
require_once 'config.php';
$data = json_decode(file_get_contents("php://input"));

if (isset($data->id)) {
    try {
        $updates = [];
        $params = ['id' => intval($data->id)];

        if (isset($data->titre)) {
            $updates[] = "titre = :titre";
            $params['titre'] = trim($data->titre);
        }
        if (isset($data->completed)) {
            $updates[] = "completed = :completed";
            $params['completed'] = $data->completed ? 1 : 0;
        }

        if (count($updates) > 0) {
            $sql = "UPDATE taches SET " . implode(", ", $updates) . " WHERE id = :id";
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
        }

        echo json_encode(["success" => true]);
    } catch (Exception $e) {
        echo json_encode(["success" => false, "message" => $e->getMessage()]);
    }
} else {
    echo json_encode(["success" => false, "message" => "ID de la tâche manquant."]);
}
?>