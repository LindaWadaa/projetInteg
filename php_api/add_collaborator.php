<?php
// add_collaborator.php : Ajouter un collaborateur à un projet
require_once 'config.php';

$data = json_decode(file_get_contents("php://input"));

if (isset($data->projet_id) && isset($data->utilisateur_id)) {
    $projet_id = intval($data->projet_id);
    $utilisateur_id = intval($data->utilisateur_id);
    $role = isset($data->role) ? trim($data->role) : 'viewer';

    try {
        // Vérifier si le collaborateur n'existe pas déjà
        $check = $pdo->prepare("SELECT id FROM projet_collaborateurs WHERE projet_id = :pid AND utilisateur_id = :uid");
        $check->execute(['pid' => $projet_id, 'uid' => $utilisateur_id]);
        
        if ($check->fetch()) {
            echo json_encode(["success" => false, "message" => "Ce collaborateur est déjà assigné"]);
            exit();
        }

        $stmt = $pdo->prepare("INSERT INTO projet_collaborateurs (projet_id, utilisateur_id, role) VALUES (:pid, :uid, :role)");
        $stmt->execute(['pid' => $projet_id, 'uid' => $utilisateur_id, 'role' => $role]);
        echo json_encode(["success" => true, "message" => "Collaborateur ajouté"]);
    } catch (Exception $e) {
        echo json_encode(["success" => false, "message" => "Erreur: " . $e->getMessage()]);
    }
} else {
    echo json_encode(["success" => false, "message" => "Données incomplètes"]);
}
?>
