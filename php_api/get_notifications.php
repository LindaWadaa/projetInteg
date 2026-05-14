<?php
require_once 'config.php';

$email = isset($_GET['email']) ? trim($_GET['email']) : '';

if (empty($email)) {
    echo json_encode([]);
    exit;
}

try {
    $stmtUser = $pdo->prepare("SELECT id FROM utilisateurs WHERE email = :email");
    $stmtUser->execute(['email' => $email]);
    $user = $stmtUser->fetch(PDO::FETCH_ASSOC);

    if (!$user) {
        echo json_encode([]);
        exit;
    }

    $stmt = $pdo->prepare("SELECT n.id, n.utilisateur_id, n.projet_id, n.type, n.message, n.lu, n.date_creation,
                                  p.titre as projet_titre
                           FROM notifications n
                           LEFT JOIN projets p ON n.projet_id = p.id
                           WHERE n.utilisateur_id = :uid
                           ORDER BY n.date_creation DESC
                           LIMIT 50");
    $stmt->execute(['uid' => $user['id']]);
    $notifications = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $notifications = array_map(function($n) {
        $n['lu'] = (bool)$n['lu'];
        return $n;
    }, $notifications);

    echo json_encode($notifications);
} catch (Exception $e) {
    echo json_encode([]);
}
?>


//récupère les notifications utilisateur.