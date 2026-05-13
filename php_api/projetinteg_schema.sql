CREATE DATABASE IF NOT EXISTS projetinteg
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE projetinteg;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS projet_collaborateurs;
DROP TABLE IF EXISTS documents;
DROP TABLE IF EXISTS commentaires;
DROP TABLE IF EXISTS projets;
DROP TABLE IF EXISTS utilisateurs;

SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE utilisateurs (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nom VARCHAR(150) NOT NULL,
  email VARCHAR(190) NOT NULL,
  mot_de_passe VARCHAR(255) NOT NULL,
  role ENUM('admin', 'client') NOT NULL DEFAULT 'client',
  connexions INT UNSIGNED NOT NULL DEFAULT 0,
  derniere_connexion DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_utilisateurs_email (email),
  KEY idx_utilisateurs_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE projets (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  titre VARCHAR(255) NOT NULL,
  client_id INT UNSIGNED NOT NULL,
  statut ENUM('En attente', 'En cours', 'Terminé') NOT NULL DEFAULT 'En attente',
  progression INT UNSIGNED NOT NULL DEFAULT 0,
  date_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  date_limite DATE NULL,
  PRIMARY KEY (id),
  KEY idx_projets_client_id (client_id),
  KEY idx_projets_date_creation (date_creation),
  KEY idx_projets_date_limite (date_limite),
  CONSTRAINT fk_projets_client
    FOREIGN KEY (client_id) REFERENCES utilisateurs (id)
    ON UPDATE CASCADE
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE projet_collaborateurs (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  projet_id INT UNSIGNED NOT NULL,
  utilisateur_id INT UNSIGNED NOT NULL,
  role ENUM('viewer', 'editor', 'admin') NOT NULL DEFAULT 'viewer',
  date_ajout DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_projet_collab (projet_id, utilisateur_id),
  KEY idx_projet_collaborateurs_utilisateur_id (utilisateur_id),
  CONSTRAINT fk_projet_collab_projet
    FOREIGN KEY (projet_id) REFERENCES projets (id)
    ON UPDATE CASCADE
    ON DELETE CASCADE,
  CONSTRAINT fk_projet_collab_utilisateur
    FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs (id)
    ON UPDATE CASCADE
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE commentaires (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  projet_id INT UNSIGNED NOT NULL,
  texte TEXT NOT NULL,
  envoye_par VARCHAR(120) NOT NULL,
  date_commentaire DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_commentaires_projet_id (projet_id),
  KEY idx_commentaires_date_commentaire (date_commentaire),
  CONSTRAINT fk_commentaires_projet
    FOREIGN KEY (projet_id) REFERENCES projets (id)
    ON UPDATE CASCADE
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE documents (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  projet_id INT UNSIGNED NOT NULL,
  nom_fichier VARCHAR(255) NOT NULL,
  chemin_fichier VARCHAR(255) NOT NULL,
  envoye_par VARCHAR(120) NOT NULL,
  date_envoi DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_documents_projet_id (projet_id),
  KEY idx_documents_date_envoi (date_envoi),
  CONSTRAINT fk_documents_projet
    FOREIGN KEY (projet_id) REFERENCES projets (id)
    ON UPDATE CASCADE
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO utilisateurs (id, nom, email, mot_de_passe, role, connexions, derniere_connexion) VALUES
  (1, 'Admin ProjetInteg', 'admin@projetinteg.local', 'admin123', 'admin', 0, NULL),
  (2, 'Alice Client', 'alice@projetinteg.local', 'client123', 'client', 0, NULL)
ON DUPLICATE KEY UPDATE
  nom = VALUES(nom),
  email = VALUES(email),
  mot_de_passe = VALUES(mot_de_passe),
  role = VALUES(role),
  connexions = VALUES(connexions),
  derniere_connexion = VALUES(derniere_connexion);

INSERT INTO projets (id, titre, client_id, statut, progression, date_creation) VALUES
  (1, 'Site vitrine', 2, 'En cours', 45, NOW())
ON DUPLICATE KEY UPDATE
  titre = VALUES(titre),
  client_id = VALUES(client_id),
  statut = VALUES(statut),
  progression = VALUES(progression),
  date_creation = VALUES(date_creation);

CREATE TABLE IF NOT EXISTS taches (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS project_images (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notifications (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;