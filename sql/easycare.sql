CREATE DATABASE IF NOT EXISTS PI;

USE PI;

CREATE TABLE IF NOT EXISTS usuarios (
	id_usuario INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    email VARCHAR(50) NOT NULL UNIQUE,
    senha VARCHAR(250) NOT NULL
);

CREATE TABLE IF NOT EXISTS documentos(
	id_documento INT AUTO_INCREMENT PRIMARY KEY,
    id_usuario INT NOT NULL,
    tipo VARCHAR(100) NOT NULL,
    titulo VARCHAR(100) NOT NULL,
    data_documentos TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    arquivo VARCHAR(300) NOT NULL,
    observacao VARCHAR(200) NOT NULL,
	FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
);

CREATE TABLE IF NOT EXISTS vinculo_familiar (
	id_vinculo INT AUTO_INCREMENT PRIMARY KEY,
    id_usuario INT NOT NULL,
    id_familiar INT NOT NULL,
    parentesco VARCHAR(100) NOT NULL,
    permissoes VARCHAR(500) NOT NULL,
    FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario),
    FOREIGN KEY (id_familiar) REFERENCES usuarios(id_usuario)
);

CREATE TABLE IF NOT EXISTS lembretes (
    id_lembretes INT AUTO_INCREMENT PRIMARY KEY,
	id_usuario INT NOT NULL,
    titulo VARCHAR(100) NOT NULL,
    data_hora DATE,
    tipo VARCHAR (100) NOT NULL,
	FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
); 

CREATE TABLE IF NOT EXISTS consulta (
	id_consulta INT AUTO_INCREMENT PRIMARY KEY,
    id_usuario INT NOT NULL,
    dt_hora DATE,
    especialidade VARCHAR(100) NOT NULL,
    local_consulta VARCHAR(100) NOT NULL,
    observacao VARCHAR(200) NOT NULL,
    FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
);

-- AQUI
ALTER TABLE usuarios ADD COLUMN foto VARCHAR(300) NULL;

CREATE TABLE IF NOT EXISTS dependentes (
    id_dependente INT AUTO_INCREMENT PRIMARY KEY,
    id_responsavel INT NOT NULL,
    nome VARCHAR(100) NOT NULL,
    sobrenome VARCHAR(100),
    cpf VARCHAR(20),
    email VARCHAR(100),
    data_nascimento DATE,
    sexo VARCHAR(20),
    altura VARCHAR(10),
    peso VARCHAR(10),
    tipo_sanguineo VARCHAR(5),
    endereco VARCHAR(200),
    medicamentos VARCHAR(300),
    doencas VARCHAR(300),
    sindrome VARCHAR(200),
    alergias VARCHAR(300),
    FOREIGN KEY (id_responsavel) REFERENCES usuarios(id_usuario)
);

ALTER TABLE lembretes ADD COLUMN descricao VARCHAR(300) NULL;

CREATE TABLE IF NOT EXISTS vinculo_itens (
    id_item INT AUTO_INCREMENT PRIMARY KEY,
    id_vinculo INT NOT NULL,
    tipo VARCHAR(20) NOT NULL,
    id_registro INT NOT NULL,
    FOREIGN KEY (id_vinculo) REFERENCES vinculo_familiar(id_vinculo) ON DELETE CASCADE
);

ALTER TABLE usuarios
    ADD COLUMN sobrenome VARCHAR(100) NULL,
    ADD COLUMN cpf VARCHAR(20) NULL,
    ADD COLUMN data_nascimento DATE NULL,
    ADD COLUMN sexo VARCHAR(20) NULL,
    ADD COLUMN altura VARCHAR(10) NULL,
    ADD COLUMN peso VARCHAR(10) NULL,
    ADD COLUMN tipo_sanguineo VARCHAR(5) NULL,
    ADD COLUMN endereco VARCHAR(200) NULL,
    ADD COLUMN medicamentos VARCHAR(300) NULL,
    ADD COLUMN doencas VARCHAR(300) NULL,
    ADD COLUMN sindrome VARCHAR(200) NULL,
    ADD COLUMN alergias VARCHAR(300) NULL;

ALTER TABLE documentos MODIFY id_usuario INT NULL;
ALTER TABLE documentos ADD COLUMN id_dependente INT NULL;
ALTER TABLE documentos ADD FOREIGN KEY (id_dependente) REFERENCES dependentes(id_dependente);

CREATE TABLE IF NOT EXISTS dependente_responsaveis (
    id_dependente_responsavel INT AUTO_INCREMENT PRIMARY KEY,
    id_dependente INT NOT NULL,
    id_usuario INT NOT NULL,
    UNIQUE (id_dependente, id_usuario),
    FOREIGN KEY (id_dependente) REFERENCES dependentes(id_dependente) ON DELETE CASCADE,
    FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
);

DROP TABLE IF EXISTS campanha_saude;
