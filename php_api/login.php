<?php
// login.php : Vérifie les identifiants et enregistre la fréquence de connexion
require_once 'config.php';

// Récupérer le contenu JSON envoyé par React
$data = json_decode(file_get_contents("php://input"));

if (isset($data->email) && isset($data->password)) {
    $email = trim($data->email);
    $password = trim($data->password);

    // Vérifier l'utilisateur
    $stmt = $pdo->prepare("SELECT id, nom, email, mot_de_passe, role, connexions FROM utilisateurs WHERE email = :email");
    $stmt->execute(['email' => $email]);
    
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    // Note: Pour plus de sécurité, il est fortement recommandé d'utiliser password_hash et password_verify en production.
    // Ici on fait une comparaison basique pour le prototypage.
    if ($user && $password === $user['mot_de_passe']) {
        
        // --- MISE À JOUR DES STATISTIQUES ---
        // Incrémenter le nombre de connexions de cet utilisateur (fréquence de connexion)
        $updateStmt = $pdo->prepare("UPDATE utilisateurs SET connexions = connexions + 1, derniere_connexion = NOW() WHERE id = :id");
        $updateStmt->execute(['id' => $user['id']]);

        // Retourner le succès à React
        echo json_encode([
            "success" => true,
            "id" => $user['id'],
            "role" => $user['role'],
            "nom" => $user['nom'],
            "email" => $user['email']
        ]);
        
    } else {
        echo json_encode(["success" => false, "message" => "Identifiants invalides."]);
    }
} else {
    echo json_encode(["success" => false, "message" => "Veuillez remplir l'email et le mot de passe."]);
}
?>


//authentification des utilisateurs.