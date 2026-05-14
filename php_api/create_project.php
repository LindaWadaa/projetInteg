<?php
require_once 'config.php';

// Récupérer le contenu JSON
$data = json_decode(file_get_contents("php://input"));

if (isset($data->titre) && isset($data->client_id)) {
    $titre = trim($data->titre);
    $client_id = intval($data->client_id);
    $statut = 'En attente';
    $progression = 0;

    try {
        $stmt = $pdo->prepare("INSERT INTO projets (titre, client_id, statut, progression) VALUES (:titre, :client_id, :statut, :progression)");
        $stmt->execute([
            'titre' => $titre,
            'client_id' => $client_id,
            'statut' => $statut,
            'progression' => $progression
        ]);

        $newId = $pdo->lastInsertId();

        echo json_encode([
            "success" => true,
            "project" => [
                "id" => $newId,
                "titre" => $titre,
                "client_id" => $client_id,
                "statut" => $statut,
                "progression" => $progression,
                "documents" => [],
                "comments" => []
            ]
        ]);
    } catch (Exception $e) {
        echo json_encode(["success" => false, "message" => "Erreur BDD: " . $e->getMessage()]);
    }
} else {
    echo json_encode(["success" => false, "message" => "Données incomplètes."]);
}
?>


//crée un nouveau projet.