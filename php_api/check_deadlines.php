<?php
// check_deadlines.php : Vérifie les projets dont la deadline est dépassée ou approche
// Peut être appelé manuellement ou via une tâche cron
require_once 'config.php';

try {
    $today = date("Y-m-d");
    $soon = date("Y-m-d", strtotime("+3 days"));

    // Projets dépassés
    $stmt = $pdo->prepare("SELECT p.id, p.titre, p.date_limite, p.client_id, u.nom as client_nom, u.email as client_email
                           FROM projets p
                           JOIN utilisateurs u ON p.client_id = u.id
                           WHERE p.date_limite IS NOT NULL AND p.date_limite < :today AND p.statut != 'Terminé'");
    $stmt->execute(['today' => $today]);
    $overdue = $stmt->fetchAll(PDO::FETCH_ASSOC);

    foreach ($overdue as $p) {
        // Vérifier si une notification a déjà été envoyée aujourd'hui
        $check = $pdo->prepare("SELECT id FROM notifications WHERE projet_id = :pid AND type = 'deadline_depassee' AND DATE(date_creation) = :today");
        $check->execute(['pid' => $p['id'], 'today' => $today]);

        if (!$check->fetch()) {
            // Notifier le client
            $msg = "Le projet « {$p['titre']} » a dépassé sa date limite du {$p['date_limite']}.";
            $notif = $pdo->prepare("INSERT INTO notifications (utilisateur_id, projet_id, type, message) VALUES (:uid, :pid, 'deadline_depassee', :msg)");
            $notif->execute(['uid' => $p['client_id'], 'pid' => $p['id'], 'msg' => $msg]);

            // Notifier tous les admins
            $admins = $pdo->query("SELECT id FROM utilisateurs WHERE role = 'admin'");
            foreach ($admins as $admin) {
                $notifA = $pdo->prepare("INSERT INTO notifications (utilisateur_id, projet_id, type, message) VALUES (:uid, :pid, 'deadline_depassee', :msg)");
                $notifA->execute(['uid' => $admin['id'], 'pid' => $p['id'], 'msg' => $msg]);
            }

            // Log email
            $logDir = __DIR__ . '/mail_log';
            if (!is_dir($logDir)) mkdir($logDir, 0777, true);
            file_put_contents($logDir . '/email.log', "[" . date("Y-m-d H:i:s") . "] EMAIL_TO: {$p['client_email']} | SUJET: Deadline dépassée - {$p['titre']} | MESSAGE: {$msg}\n", FILE_APPEND);
        }
    }

    // Projets dont la deadline approche (dans 3 jours)
    $stmt2 = $pdo->prepare("SELECT p.id, p.titre, p.date_limite, p.client_id, u.email as client_email
                            FROM projets p
                            JOIN utilisateurs u ON p.client_id = u.id
                            WHERE p.date_limite IS NOT NULL AND p.date_limite BETWEEN :today AND :soon AND p.statut != 'Terminé'");
    $stmt2->execute(['today' => $today, 'soon' => $soon]);
    $approaching = $stmt2->fetchAll(PDO::FETCH_ASSOC);

    foreach ($approaching as $p) {
        $check = $pdo->prepare("SELECT id FROM notifications WHERE projet_id = :pid AND type = 'deadline_approche' AND DATE(date_creation) = :today");
        $check->execute(['pid' => $p['id'], 'today' => $today]);

        if (!$check->fetch()) {
            $msg = "Le projet « {$p['titre']} » approche de sa date limite ({$p['date_limite']}).";
            $notif = $pdo->prepare("INSERT INTO notifications (utilisateur_id, projet_id, type, message) VALUES (:uid, :pid, 'deadline_approche', :msg)");
            $notif->execute(['uid' => $p['client_id'], 'pid' => $p['id'], 'msg' => $msg]);

            $admins = $pdo->query("SELECT id FROM utilisateurs WHERE role = 'admin'");
            foreach ($admins as $admin) {
                $notifA = $pdo->prepare("INSERT INTO notifications (utilisateur_id, projet_id, type, message) VALUES (:uid, :pid, 'deadline_approche', :msg)");
                $notifA->execute(['uid' => $admin['id'], 'pid' => $p['id'], 'msg' => $msg]);
            }

            $logDir = __DIR__ . '/mail_log';
            if (!is_dir($logDir)) mkdir($logDir, 0777, true);
            file_put_contents($logDir . '/email.log', "[" . date("Y-m-d H:i:s") . "] EMAIL_TO: {$p['client_email']} | SUJET: Deadline approche - {$p['titre']} | MESSAGE: {$msg}\n", FILE_APPEND);
        }
    }

    echo json_encode(["success" => true, "overdue" => count($overdue), "approaching" => count($approaching)]);
} catch (Exception $e) {
    echo json_encode(["success" => false, "message" => $e->getMessage()]);
}
?>