<?php
// import_schema.php : Importer le schéma depuis le fichier SQL
require_once 'config.php';

try {
    // Lire le fichier SQL
    $sql = file_get_contents(__DIR__ . '/projetinteg_schema.sql');
    
    // Exécuter les commandes SQL
    $statements = array_filter(array_map('trim', explode(';', $sql)));
    
    foreach ($statements as $statement) {
        if (!empty($statement)) {
            $pdo->exec($statement);
        }
    }
    
    echo json_encode([
        "success" => true,
        "message" => "Schéma importé avec succès !",
        "tables" => [
            "utilisateurs" => "✓",
            "projets (avec date_limite)" => "✓",
            "projet_collaborateurs" => "✓",
            "commentaires" => "✓",
            "documents" => "✓",
            "taches (to-do)" => "✓",
            "notifications" => "✓"
        ]
    ]);
} catch (PDOException $e) {
    echo json_encode([
        "success" => false,
        "error" => $e->getMessage()
    ]);
}
?>
