<?php
require_once 'config.php';

try {
    // 1. Créer l'utilisateur
    $stmt = $pdo->prepare("INSERT IGNORE INTO utilisateurs (nom, email, mot_de_passe, role) VALUES (:nom, :email, :mdp, 'client')");
    $stmt->execute(['nom' => 'Linda', 'email' => 'wdaalinda424@gmail.com', 'mdp' => 'linda123']);

    // Récupérer son id
    $user = $pdo->prepare("SELECT id FROM utilisateurs WHERE email = :email");
    $user->execute(['email' => 'wdaalinda424@gmail.com']);
    $clientId = $user->fetchColumn();

    // 2. Créer un projet pour ce client
    $check = $pdo->prepare("SELECT id FROM projets WHERE titre = 'ProjetVet' AND client_id = :cid");
    $check->execute(['cid' => $clientId]);
    if (!$check->fetch()) {
        $proj = $pdo->prepare("INSERT INTO projets (titre, client_id, statut, progression, date_creation, date_limite) VALUES (:titre, :cid, 'En cours', 10, NOW(), DATE_ADD(NOW(), INTERVAL 7 DAY))");
        $proj->execute(['titre' => 'ProjetVet', 'cid' => $clientId]);
    }

    echo json_encode(["success" => true, "message" => "User Linda + ProjetVet créés (ou déjà existants). Client ID: $clientId"]);
} catch (Exception $e) {
    echo json_encode(["success" => false, "message" => $e->getMessage()]);
}
