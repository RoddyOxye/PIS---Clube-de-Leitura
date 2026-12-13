CREATE DATABASE IF NOT EXISTS clube_leitura
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_0900_ai_ci;

USE clube_leitura;
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS utilizador (
    id_utilizador INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(120) NOT NULL,
    email VARCHAR(254) NOT NULL,
    password_hash VARCHAR(255) NULL,
    google_sub VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NULL,
    perfil ENUM('leitor', 'administrador') NOT NULL DEFAULT 'leitor',
    CONSTRAINT uq_utilizador_email UNIQUE (email),
    CONSTRAINT uq_utilizador_google_sub UNIQUE (google_sub),
    CONSTRAINT ck_utilizador_login CHECK (
        password_hash IS NOT NULL OR google_sub IS NOT NULL
    )
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS autor (
    id_autor INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(150) NOT NULL,
    INDEX ix_autor_nome (nome)
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS genero (
    id_genero INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    CONSTRAINT uq_genero_nome UNIQUE (nome)
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS livro (
    id_livro INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    titulo VARCHAR(255) NOT NULL,
    isbn CHAR(13) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    ano_publicacao SMALLINT UNSIGNED NULL,
    sinopse TEXT NULL,
    numero_paginas SMALLINT UNSIGNED NULL,
    capa_url VARCHAR(2048) NULL,
    CONSTRAINT uq_livro_isbn UNIQUE (isbn),
    CONSTRAINT ck_livro_isbn13 CHECK (REGEXP_LIKE(isbn, '^(978|979)[0-9]{10}$')),
    CONSTRAINT ck_livro_paginas CHECK (numero_paginas > 0),
    INDEX ix_livro_titulo (titulo),
    INDEX ix_livro_ano (ano_publicacao)
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS livro_autor (
    id_livro INT UNSIGNED NOT NULL,
    id_autor INT UNSIGNED NOT NULL,
    PRIMARY KEY (id_livro, id_autor),
    CONSTRAINT fk_livro_autor_livro FOREIGN KEY (id_livro)
        REFERENCES livro (id_livro) ON DELETE CASCADE,
    CONSTRAINT fk_livro_autor_autor FOREIGN KEY (id_autor)
        REFERENCES autor (id_autor) ON DELETE RESTRICT
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS livro_genero (
    id_livro INT UNSIGNED NOT NULL,
    id_genero INT UNSIGNED NOT NULL,
    PRIMARY KEY (id_livro, id_genero),
    CONSTRAINT fk_livro_genero_livro FOREIGN KEY (id_livro)
        REFERENCES livro (id_livro) ON DELETE CASCADE,
    CONSTRAINT fk_livro_genero_genero FOREIGN KEY (id_genero)
        REFERENCES genero (id_genero) ON DELETE RESTRICT
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS critica (
    id_critica INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_livro INT UNSIGNED NOT NULL,
    id_utilizador INT UNSIGNED NOT NULL,
    classificacao TINYINT UNSIGNED NOT NULL,
    texto TEXT NOT NULL,
    data TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_critica_livro_utilizador UNIQUE (id_livro, id_utilizador),
    CONSTRAINT ck_critica_classificacao CHECK (classificacao BETWEEN 1 AND 5),
    CONSTRAINT fk_critica_livro FOREIGN KEY (id_livro)
        REFERENCES livro (id_livro) ON DELETE CASCADE,
    CONSTRAINT fk_critica_utilizador FOREIGN KEY (id_utilizador)
        REFERENCES utilizador (id_utilizador) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS estado_leitura (
    id_utilizador INT UNSIGNED NOT NULL,
    id_livro INT UNSIGNED NOT NULL,
    estado ENUM('quero_ler', 'a_ler', 'lido') NOT NULL,
    PRIMARY KEY (id_utilizador, id_livro),
    CONSTRAINT fk_estado_utilizador FOREIGN KEY (id_utilizador)
        REFERENCES utilizador (id_utilizador) ON DELETE CASCADE,
    CONSTRAINT fk_estado_livro FOREIGN KEY (id_livro)
        REFERENCES livro (id_livro) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS lista (
    id_lista INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_utilizador INT UNSIGNED NOT NULL,
    nome VARCHAR(120) NOT NULL,
    CONSTRAINT fk_lista_utilizador FOREIGN KEY (id_utilizador)
        REFERENCES utilizador (id_utilizador) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS lista_livro (
    id_lista INT UNSIGNED NOT NULL,
    id_livro INT UNSIGNED NOT NULL,
    PRIMARY KEY (id_lista, id_livro),
    CONSTRAINT fk_lista_livro_lista FOREIGN KEY (id_lista)
        REFERENCES lista (id_lista) ON DELETE CASCADE,
    CONSTRAINT fk_lista_livro_livro FOREIGN KEY (id_livro)
        REFERENCES livro (id_livro) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS clube (
    id_clube INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(150) NOT NULL,
    id_criador INT UNSIGNED NOT NULL,
    id_livro_atual INT UNSIGNED NULL,
    CONSTRAINT fk_clube_criador FOREIGN KEY (id_criador)
        REFERENCES utilizador (id_utilizador) ON DELETE RESTRICT,
    CONSTRAINT fk_clube_livro_atual FOREIGN KEY (id_livro_atual)
        REFERENCES livro (id_livro) ON DELETE SET NULL
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS membro_clube (
    id_membro INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_clube INT UNSIGNED NOT NULL,
    id_utilizador INT UNSIGNED NOT NULL,
    CONSTRAINT uq_membro_clube_utilizador UNIQUE (id_clube, id_utilizador),
    CONSTRAINT uq_membro_clube_membro UNIQUE (id_clube, id_membro),
    CONSTRAINT fk_membro_clube FOREIGN KEY (id_clube)
        REFERENCES clube (id_clube) ON DELETE CASCADE,
    CONSTRAINT fk_membro_utilizador FOREIGN KEY (id_utilizador)
        REFERENCES utilizador (id_utilizador) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS sessao (
    id_sessao INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_clube INT UNSIGNED NOT NULL,
    id_livro INT UNSIGNED NOT NULL,
    nome VARCHAR(150) NOT NULL,
    data_hora DATETIME NOT NULL,
    CONSTRAINT uq_sessao_clube_sessao UNIQUE (id_clube, id_sessao),
    CONSTRAINT fk_sessao_clube FOREIGN KEY (id_clube)
        REFERENCES clube (id_clube) ON DELETE CASCADE,
    CONSTRAINT fk_sessao_livro FOREIGN KEY (id_livro)
        REFERENCES livro (id_livro) ON DELETE RESTRICT,
    INDEX ix_sessao_clube_data (id_clube, data_hora)
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS inscricao_sessao (
    id_sessao INT UNSIGNED NOT NULL,
    id_membro INT UNSIGNED NOT NULL,
    id_clube INT UNSIGNED NOT NULL,
    PRIMARY KEY (id_sessao, id_membro),
    CONSTRAINT fk_inscricao_sessao FOREIGN KEY (id_clube, id_sessao)
        REFERENCES sessao (id_clube, id_sessao) ON DELETE CASCADE,
    CONSTRAINT fk_inscricao_membro FOREIGN KEY (id_clube, id_membro)
        REFERENCES membro_clube (id_clube, id_membro) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS mensagem (
    id_mensagem INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_membro INT UNSIGNED NOT NULL,
    texto TEXT NOT NULL,
    data_hora TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_mensagem_membro FOREIGN KEY (id_membro)
        REFERENCES membro_clube (id_membro) ON DELETE CASCADE,
    INDEX ix_mensagem_membro_data (id_membro, data_hora)
) ENGINE = InnoDB;

CREATE OR REPLACE VIEW classificacao_livro AS
SELECT l.id_livro,
       AVG(c.classificacao) AS classificacao_media,
       COUNT(c.id_critica) AS total_criticas
FROM livro AS l
LEFT JOIN critica AS c ON c.id_livro = l.id_livro
GROUP BY l.id_livro;
START TRANSACTION;

INSERT INTO genero (nome)
VALUES ('Fantasia'), ('Romance'), ('Ficção gótica')
ON DUPLICATE KEY UPDATE nome = genero.nome;

INSERT INTO autor (nome)
SELECT 'J. R. R. Tolkien' WHERE NOT EXISTS (
    SELECT 1 FROM autor WHERE nome = 'J. R. R. Tolkien'
);

INSERT INTO autor (nome)
SELECT 'Jane Austen' WHERE NOT EXISTS (
    SELECT 1 FROM autor WHERE nome = 'Jane Austen'
);

INSERT INTO autor (nome)
SELECT 'Mary Shelley' WHERE NOT EXISTS (
    SELECT 1 FROM autor WHERE nome = 'Mary Shelley'
);

INSERT INTO livro (titulo, isbn, sinopse, capa_url)
VALUES
    ('The Hobbit', '9780547928227',
     'Bilbo Baggins parte numa aventura com um grupo de anões.',
     'https://covers.openlibrary.org/b/isbn/9780547928227-L.jpg'),
    ('Pride and Prejudice', '9780141439518',
     'Elizabeth Bennet revê as primeiras impressões sobre o senhor Darcy.',
     'https://covers.openlibrary.org/b/isbn/9780141439518-L.jpg'),
    ('Frankenstein', '9780141439471',
     'Victor Frankenstein dá vida a uma criatura e enfrenta as consequências.',
     'https://covers.openlibrary.org/b/isbn/9780141439471-L.jpg')
ON DUPLICATE KEY UPDATE id_livro = livro.id_livro;

INSERT INTO livro_autor (id_livro, id_autor)
SELECT l.id_livro, MIN(a.id_autor)
FROM livro AS l
JOIN autor AS a ON a.nome = CASE l.isbn
    WHEN '9780547928227' THEN 'J. R. R. Tolkien'
    WHEN '9780141439518' THEN 'Jane Austen'
    WHEN '9780141439471' THEN 'Mary Shelley'
END
WHERE l.isbn IN ('9780547928227', '9780141439518', '9780141439471')
  AND NOT EXISTS (SELECT 1 FROM livro_autor AS la WHERE la.id_livro = l.id_livro)
GROUP BY l.id_livro;

INSERT INTO livro_genero (id_livro, id_genero)
SELECT l.id_livro, g.id_genero
FROM livro AS l
JOIN genero AS g ON g.nome = CASE l.isbn
    WHEN '9780547928227' THEN 'Fantasia'
    WHEN '9780141439518' THEN 'Romance'
    WHEN '9780141439471' THEN 'Ficção gótica'
END
WHERE l.isbn IN ('9780547928227', '9780141439518', '9780141439471')
  AND NOT EXISTS (SELECT 1 FROM livro_genero AS lg WHERE lg.id_livro = l.id_livro);

COMMIT;
