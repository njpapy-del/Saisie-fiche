-- Initialisation PostgreSQL — Fiches Terrain UCT
-- Ce fichier est exécuté UNE SEULE FOIS au premier démarrage du container

-- Extensions utiles
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "unaccent";

-- Index de recherche full-text (créés après la création des tables par SQLAlchemy)
-- Les tables sont créées automatiquement par SQLAlchemy au démarrage de l'app

-- Commentaires pour documentation
COMMENT ON DATABASE fiches_terrain IS 'Base de données fiches terrain UCT — isolée de LNAYCRM';
