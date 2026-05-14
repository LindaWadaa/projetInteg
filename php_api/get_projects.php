<?php
// get_projects.php : Renvoie les projets en fonction du rôle
require_once 'config.php';

$email = isset($_GET['email']) ? trim($_GET['email']) : '';

if(empty($email)) {
    echo json_encode([]);
    exit;
}

// 1. Déterminer si la personne est admin ou client
$stmtUser = $pdo->prepare("SELECT id, role FROM utilisateurs WHERE email = :email");
$stmtUser->execute(['email' => $email]);
$user = $stmtUser->fetch(PDO::FETCH_ASSOC);

if(!$user) {
    echo json_encode([]);
    exit;
}

// 2. Si c'est l'admin, il voit tout. Si c'est le client, il voit que ses projets.
// Tri : projets en retard en premier, puis deadline la plus proche
if($user['role'] === 'admin') {
    $stmt = $pdo->prepare("SELECT p.*, u.nom as client_name, u.email as client_email
                           FROM projets p
                           JOIN utilisateurs u ON p.client_id = u.id
                           ORDER BY
                             CASE
                               WHEN p.date_limite IS NOT NULL AND p.date_limite < CURDATE() AND p.statut != 'Terminé' THEN 0
                               WHEN p.date_limite IS NOT NULL AND p.statut != 'Terminé' THEN 1
                               ELSE 2
                             END,
                             p.date_limite ASC,
                             p.date_creation DESC");
    $stmt->execute();
} else {
    $stmt = $pdo->prepare("SELECT p.*, u.nom as client_name, u.email as client_email
                           FROM projets p
                           JOIN utilisateurs u ON p.client_id = u.id
                           WHERE p.client_id = :id
                           ORDER BY
                             CASE
                               WHEN p.date_limite IS NOT NULL AND p.date_limite < CURDATE() AND p.statut != 'Terminé' THEN 0
                               WHEN p.date_limite IS NOT NULL AND p.statut != 'Terminé' THEN 1
                               ELSE 2
                             END,
                             p.date_limite ASC,
                             p.date_creation DESC");
    $stmt->execute(['id' => $user['id']]);
}

$projects = $stmt->fetchAll(PDO::FETCH_ASSOC);

// On joint la table des documents et des commentaires
foreach ($projects as &$p) {
    // Get comments
    $stmtC = $pdo->prepare("SELECT id, texte as text, envoye_par as sender, DATE(date_commentaire) as date FROM commentaires WHERE projet_id = :pid ORDER BY date_commentaire ASC");
    $stmtC->execute(['pid' => $p['id']]);
    $p['comments'] = $stmtC->fetchAll(PDO::FETCH_ASSOC);

    // Get tasks (avec gestion si la table n'existe pas encore)
    try {
        $stmtT = $pdo->prepare("SELECT id, projet_id, titre, completed FROM taches WHERE projet_id = :pid ORDER BY date_creation ASC");
        $stmtT->execute(['pid' => $p['id']]);
        $tasks = $stmtT->fetchAll(PDO::FETCH_ASSOC);
        foreach ($tasks as &$t) {
            $t['completed'] = (bool)$t['completed'];
        }
        $p['tasks'] = $tasks;
    } catch (Exception $e) {
        $p['tasks'] = [];
    }

    // Get images
    try {
        $stmtI = $pdo->prepare("SELECT id, filename, filepath, uploaded_by, DATE(date_upload) as date_upload FROM project_images WHERE projet_id = :pid ORDER BY date_upload DESC");
        $stmtI->execute(['pid' => $p['id']]);
        $p['images'] = $stmtI->fetchAll(PDO::FETCH_ASSOC);
    } catch (Exception $e) {
        $p['images'] = [];
    }

    // Get documents
    $stmtD = $pdo->prepare("SELECT id, nom_fichier as name, chemin_fichier as path, envoye_par as sender, DATE(date_envoi) as date FROM documents WHERE projet_id = :pid ORDER BY date_envoi DESC");
    $stmtD->execute(['pid' => $p['id']]);
    $p['documents'] = $stmtD->fetchAll(PDO::FETCH_ASSOC);
}

echo json_encode($projects);
?>


//renvoie les projets selon le rôle de l’utilisateur.