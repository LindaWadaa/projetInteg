<?php
require_once 'config.php';

$projet_id = isset($_GET['projet_id']) ? intval($_GET['projet_id']) : 0;

if ($projet_id > 0) {
    try {
        $stmt = $pdo->prepare("SELECT id, projet_id, titre, completed FROM taches WHERE projet_id = :pid ORDER BY date_creation ASC");
        $stmt->execute(['pid' => $projet_id]);
        $tasks = $stmt->fetchAll(PDO::FETCH_ASSOC);

        $tasks = array_map(function($t) {
            $t['completed'] = (bool)$t['completed'];
            return $t;
        }, $tasks);

        echo json_encode($tasks);
    } catch (Exception $e) {
        echo json_encode([]);
    }
} else {
    echo json_encode([]);
}
?>