<?php
require_once 'config.php';

if (isset($_POST['projet_id']) && isset($_POST['uploaded_by']) && isset($_FILES['image'])) {
    $projet_id = intval($_POST['projet_id']);
    $uploaded_by = $_POST['uploaded_by'];
    $file = $_FILES['image'];

    $upload_dir = 'uploads/';
    if (!is_dir($upload_dir)) mkdir($upload_dir, 0777, true);

    $ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
    $allowed = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'];
    if (!in_array($ext, $allowed)) {
        echo json_encode(["success" => false, "message" => "Format non autorisé. Utilisez jpg, png, gif, webp, svg."]);
        exit;
    }

    $unique_name = time() . '_' . preg_replace("/[^a-zA-Z0-9.\-_]/", "", basename($file['name']));
    $target_file = $upload_dir . $unique_name;

    if (move_uploaded_file($file['tmp_name'], $target_file)) {
        try {
            $stmt = $pdo->prepare("INSERT INTO project_images (projet_id, filename, filepath, uploaded_by, date_upload) VALUES (:pid, :name, :path, :by, NOW())");
            $stmt->execute([
                'pid' => $projet_id,
                'name' => basename($file['name']),
                'path' => $unique_name,
                'by' => $uploaded_by
            ]);

            $newId = $pdo->lastInsertId();
            echo json_encode([
                "success" => true,
                "image" => [
                    "id" => $newId,
                    "filename" => basename($file['name']),
                    "filepath" => $unique_name,
                    "uploaded_by" => $uploaded_by,
                    "date_upload" => date("Y-m-d")
                ]
            ]);
        } catch (Exception $e) {
            echo json_encode(["success" => false, "message" => $e->getMessage()]);
        }
    } else {
        echo json_encode(["success" => false, "message" => "Erreur lors de l'upload."]);
    }
} else {
    echo json_encode(["success" => false, "message" => "Données manquantes."]);
}
?>