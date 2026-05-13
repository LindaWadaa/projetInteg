<?php
require_once 'config.php';

// Form-data request for file uploads
if (isset($_POST['projet_id']) && isset($_POST['envoye_par']) && isset($_FILES['document'])) {
    $projet_id = intval($_POST['projet_id']);
    $envoye_par = $_POST['envoye_par'];
    $file = $_FILES['document'];

    $upload_dir = 'uploads/';
    if (!is_dir($upload_dir)) {
        mkdir($upload_dir, 0777, true);
    }

    $nom_fichier = basename($file['name']);
    $unique_name = time() . '_' . preg_replace("/[^a-zA-Z0-9.\-_]/", "", $nom_fichier);
    $target_file = $upload_dir . $unique_name;

    if (move_uploaded_file($file['tmp_name'], $target_file)) {
        try {
            $stmt = $pdo->prepare("INSERT INTO documents (projet_id, nom_fichier, chemin_fichier, envoye_par, date_envoi) VALUES (:pid, :nom, :chemin, :env, NOW())");
            $stmt->execute([
                'pid' => $projet_id,
                'nom' => $nom_fichier,
                'chemin' => $unique_name,
                'env' => $envoye_par
            ]);

            $newId = $pdo->lastInsertId();
            echo json_encode([
                "success" => true,
                "document" => [
                    "id" => $newId,
                    "name" => $nom_fichier,
                    "path" => $unique_name,
                    "sender" => $envoye_par,
                    "date" => date("Y-m-d")
                ]
            ]);
        } catch(Exception $e) {
            echo json_encode(["success" => false, "message" => $e->getMessage()]);
        }
    } else {
        echo json_encode(["success" => false, "message" => "Erreur lors de l'upload du fichier."]);
    }
} else {
    echo json_encode(["success" => false, "message" => "Données ou fichier manquants."]);
}
?>
