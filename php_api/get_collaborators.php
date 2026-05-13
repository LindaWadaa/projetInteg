<?php
// get_collaborators.php : Récupérer les collaborateurs d'un projet
require_once 'config.php';

$projet_id = isset($_GET['projet_id']) ? intval($_GET['projet_id']) : 0;

if (!$projet_id) {
    echo json_encode([]);
    exit;
}

try {
    $stmt = $pdo->prepare("
        SELECT pc.id, u.id as utilisateur_id, u.nom, u.email, pc.role, pc.date_ajout
        FROM projet_collaborateurs pc
        JOIN utilisateurs u ON pc.utilisateur_id = u.id
        WHERE pc.projet_id = :pid
        ORDER BY pc.date_ajout DESC
    ");
    $stmt->execute(['pid' => $projet_id]);
    $collaborateurs = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo json_encode($collaborateurs);
} catch (Exception $e) {
    echo json_encode(["error" => $e->getMessage()]);
}
?>
