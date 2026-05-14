<?php
require_once 'config.php';

$data = json_decode(file_get_contents("php://input"));

if (isset($data->nom) && isset($data->email) && isset($data->password)) {
    try {
        $check = $pdo->prepare("SELECT id FROM utilisateurs WHERE email = :email");
        $check->execute(['email' => trim($data->email)]);
        if ($check->fetch()) {
            echo json_encode(["success" => false, "message" => "Cet email est déjà utilisé."]);
            exit;
        }

        $stmt = $pdo->prepare("INSERT INTO utilisateurs (nom, email, mot_de_passe, role) VALUES (:nom, :email, :mdp, 'client')");
        $stmt->execute([
            'nom' => trim($data->nom),
            'email' => trim($data->email),
            'mdp' => trim($data->password)
        ]);

        echo json_encode(["success" => true, "message" => "Compte créé avec succès ! Vous pouvez maintenant vous connecter."]);
    } catch (Exception $e) {
        echo json_encode(["success" => false, "message" => $e->getMessage()]);
    }
} else {
    echo json_encode(["success" => false, "message" => "Tous les champs sont requis."]);
}


//création d’un nouvel utilisateur.