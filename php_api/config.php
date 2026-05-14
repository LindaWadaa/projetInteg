<?php
// config.php : Connexion à la base de données et gestion de la sécurité (CORS)

// --- Autoriser React à communiquer avec PHP (CORS) ---
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

// Si c'est une requête "Pre-flight" de React (OPTIONS), on répond immédiatement avec succès
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit();
}

// --- Paramètres de connexion MySQL (XAMPP par défaut) ---
$host = "127.0.0.1";
$db_name = "projetinteg";
$username = "root";  // Nom d'utilisateur par défaut sous XAMPP
$password = "";      // Mot de passe vide par défaut sous XAMPP

try {
    // Connexion via PDO
    $pdo = new PDO("mysql:host=" . $host . ";dbname=" . $db_name . ";charset=utf8", $username, $password);
    // Affichage précis des erreurs SQL
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch(PDOException $exception) {
    echo json_encode(["success" => false, "message" => "Erreur de connexion à la base de données: " . $exception->getMessage()]);
    exit();
}
?>


//connexion à la base MySQL