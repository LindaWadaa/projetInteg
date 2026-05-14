<?php
// get_clients.php : Récupère la liste des clients et leurs statistiques de connexion
require_once 'config.php';

// Optionnel: vérifier si c'est bien l'administrateur
// On récupère tous les utilisateurs ayant le rôle "client"
$stmt = $pdo->prepare("SELECT id, nom, email, connexions, derniere_connexion FROM utilisateurs WHERE role = 'client' ORDER BY derniere_connexion DESC");
$stmt->execute();

$clients = $stmt->fetchAll(PDO::FETCH_ASSOC);

echo json_encode($clients);
?>


//renvoie la liste des clients avec leurs statistiques de connexion