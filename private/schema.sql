-- Import in a dedicated MySQL 8 / MariaDB database; grant SELECT, UPDATE to runtime user.
CREATE TABLE IF NOT EXISTS app_state (id INT PRIMARY KEY, payload JSON NOT NULL) ENGINE=InnoDB;
INSERT IGNORE INTO app_state (id,payload) VALUES (1,'{"users":{},"history":{},"posts":{},"notices":{},"orders":{},"limits":{},"ad":{"publisher":"","slot":""}}');
