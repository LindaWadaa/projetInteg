<?php
// migrate.php : Ajoute les nouvelles tables (taches, notifications) SANS supprimer les données existantes
require_once 'config.php';

$results = [];

try {
    $pdo->exec("CREATE TABLE IF NOT EXISTS taches (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      projet_id INT UNSIGNED NOT NULL,
      titre VARCHAR(255) NOT NULL,
      completed TINYINT(1) NOT NULL DEFAULT 0,
      date_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_taches_projet_id (projet_id),
      CONSTRAINT fk_taches_projet
        FOREIGN KEY (projet_id) REFERENCES projets (id)
        ON UPDATE CASCADE
        ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    $results['taches'] = '✓ Créée';
} catch (Exception $e) {
    $results['taches'] = '✗ ' . $e->getMessage();
}

try {
    $pdo->exec("CREATE TABLE IF NOT EXISTS notifications (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      utilisateur_id INT UNSIGNED NOT NULL,
      projet_id INT UNSIGNED NULL,
      type VARCHAR(50) NOT NULL DEFAULT 'info',
      message TEXT NOT NULL,
      lu TINYINT(1) NOT NULL DEFAULT 0,
      date_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_notifications_utilisateur (utilisateur_id),
      KEY idx_notifications_lu (lu),
      CONSTRAINT fk_notifications_utilisateur
        FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs (id)
        ON UPDATE CASCADE
        ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    $results['notifications'] = '✓ Créée';
} catch (Exception $e) {
    $results['notifications'] = '✗ ' . $e->getMessage();
}

try {
    $pdo->exec("CREATE TABLE IF NOT EXISTS project_images (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      projet_id INT UNSIGNED NOT NULL,
      filename VARCHAR(255) NOT NULL,
      filepath VARCHAR(255) NOT NULL,
      uploaded_by VARCHAR(120) NOT NULL,
      date_upload DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_images_projet_id (projet_id),
      CONSTRAINT fk_images_projet
        FOREIGN KEY (projet_id) REFERENCES projets (id)
        ON UPDATE CASCADE
        ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    $results['project_images'] = '✓ Créée';
} catch (Exception $e) {
    $results['project_images'] = '✗ ' . $e->getMessage();
}

echo json_encode(["success" => true, "message" => "Migration terminée", "tables" => $results], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
?>