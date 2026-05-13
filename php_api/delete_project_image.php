<?php
require_once 'config.php';
$data = json_decode(file_get_contents("php://input"));

if (isset($data->id)) {
    try {
        $stmt = $pdo->prepare("SELECT filepath FROM project_images WHERE id = :id");
        $stmt->execute(['id' => intval($data->id)]);
        $img = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($img) {
            $filepath = __DIR__ . '/uploads/' . $img['filepath'];
            if (file_exists($filepath)) unlink($filepath);
        }

        $del = $pdo->prepare("DELETE FROM project_images WHERE id = :id");
        $del->execute(['id' => intval($data->id)]);
        echo json_encode(["success" => true]);
    } catch (Exception $e) {
        echo json_encode(["success" => false, "message" => $e->getMessage()]);
    }
} else {
    echo json_encode(["success" => false, "message" => "ID manquant."]);
}
?>