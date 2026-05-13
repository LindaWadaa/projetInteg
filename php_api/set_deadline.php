<?php
// set_deadline.php : Définir la date limite d'un projet
require_once 'config.php';

$data = json_decode(file_get_contents("php://input"));

if (isset($data->projet_id) && isset($data->date_limite)) {
    $projet_id = intval($data->projet_id);
    $date_limite = trim($data->date_limite);

    try {
        $stmt = $pdo->prepare("UPDATE projets SET date_limite = :date_limite WHERE id = :id");
        $stmt->execute(['date_limite' => $date_limite, 'id' => $projet_id]);
        echo json_encode(["success" => true, "message" => "Date limite mise à jour"]);
    } catch (Exception $e) {
        echo json_encode(["success" => false, "message" => "Erreur: " . $e->getMessage()]);
    }
} else {
    echo json_encode(["success" => false, "message" => "Données incomplètes"]);
}
?>
