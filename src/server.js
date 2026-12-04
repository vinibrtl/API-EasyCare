//configs:
const express = require('express')
require('dotenv').config()
//importando do arquivo do banco de dados
const db = require('./database')
const cors = require('cors');

const app = express()
const port = process.env.PORT || 3000
app.use(cors());

app.use(express.json())
//-----------------------------------------------------------------
app.get('/', (req, res) => {
    res.json({message: "API CRUD com Express e MySQL"})
})

// USUARIO

app.post('/usuarios', async (req, res) => {
    try {
        const {nome, email, senha} = req.body

        if(!nome || !email || !senha){
            return res.status(400).json({ message: 'Todos os campos são obrigatórios'})
        }

        const senhaHash = await bcrypt.hash(senha, 10)

        const [resultado] = await db.query(
            'INSERT INTO usuarios(nome, email, senha) VALUES (?, ?, ?)',
            [nome, email, senhaHash]
        )

        res.status(201).json({
            id_usuario: resultado.insertId,
            nome,
            email
        })
    }  catch (error) {
    console.error('Erro no cadastro:', error);

    res.status(500).json({
        message: 'Erro ao cadastrar usuário'
    });
}
})

app.post('/api/login', async (req, res) => {
    try {
      const { email, senha } = req.body;
  
      if (!email || !senha) {
        return res.status(400).json({ message: 'E-mail e senha são obrigatórios' });
      }
  
      const [usuarios] = await db.query('SELECT * FROM usuarios WHERE email = ?', [email]);
  
      if (usuarios.length === 0) {
        return res.status(401).json({ message: 'E-mail ou senha inválidos' });
      }
  
      const usuario = usuarios[0];
      const senhaOk = await bcrypt.compare(senha, usuario.senha);
      if (!senhaOk) {
        return res.status(401).json({ message: 'E-mail ou senha inválidos' });
      }
  
      //req.session.usuarioId = usuario.id_usuario;
  
      res.json({
        id: usuario.id_usuario,
        nome: usuario.nome,
        email: usuario.email,
        message: 'Login realizado com sucesso',
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Erro ao fazer login' });
    }
  });
  
  // Dados do usuário logado
  /*app.get('/api/usuario', exigirLogin, async (req, res) => {
    try {
      const [usuarios] = await db.query(
        'SELECT id, nome, email, criado_em FROM usuarios WHERE id = ?',
        [req.session.usuarioId]
      );
  
      if (usuarios.length === 0) {
        return res.status(404).json({ message: 'Usuário não encontrado' });
      }
  
      res.json(usuarios[0]);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Erro ao buscar usuário' });
    }
  });  */


app.get('/usuario', async (req, res) => {
    try {
        const [usuarios] = await db.query(
            'SELECT id_usuario, nome, email FROM usuarios'
        );

        res.json(usuarios);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao listar usuários' });
    }
});


app.get('/usuario/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const [usuarios] = await db.query(
            'SELECT id_usuario, nome, email, foto FROM usuarios WHERE id_usuario = ?',
            [id]
        );

        if (usuarios.length === 0) {
            return res.status(404).json({
                message: 'Usuário não encontrado'
            });
        }

        res.json(usuarios[0]);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao buscar usuário' });
    }
});


app.put('/usuario/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { nome, email } = req.body;

        if (!nome || !email) {
            return res.status(400).json({
                message: 'Nome e e-mail são obrigatórios'
            });
        }

        const [resultado] = await db.query(
            'UPDATE usuarios SET nome = ?, email = ? WHERE id_usuario = ?',
            [nome, email, id]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                message: 'Usuário não encontrado'
            });
        }

        res.json({ message: 'Usuário atualizado com sucesso' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao atualizar usuário' });
    }
});


app.delete('/usuario/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const [resultado] = await db.query(
            'DELETE FROM usuarios WHERE id_usuario = ?',
            [id]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                message: 'Usuário não encontrado'
            });
        }

        res.json({ message: 'Usuário excluído com sucesso' });

    } catch (error) {
        console.error(error);

        if (error.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(409).json({
                message: 'Não é possível excluir um usuário com registros vinculados'
            });
        }

        res.status(500).json({ message: 'Erro ao excluir usuário' });
    }
});


app.get('/documentos', async (req, res) => {
    try {
        const idUsuario = pegarIdUsuario(req, res);
        if (!idUsuario) return;

        const [documentos] = await db.query(
            'SELECT * FROM documentos WHERE id_usuario = ?',
            [idUsuario]
        );

        res.json(documentos);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao listar documentos' });
    }
});

app.post('/documentos', receberArquivo, async (req, res) => {
    try {
        const arquivo = req.file ? `/uploads/${req.file.filename}` : null;

        const idUsuario = pegarIdUsuario(req, res);
        if (!idUsuario) {
            apagarArquivo(arquivo);
            return;
        }

        const { tipo, titulo, observacao } = req.body;

        if (!tipo || !titulo || !arquivo) {
            apagarArquivo(arquivo);
            return res.status(400).json({
                message: 'Preencha os campos obrigatórios'
            });
        }

        const [resultado] = await db.query(
            'INSERT INTO documentos (id_usuario, tipo, titulo, arquivo, observacao) VALUES (?, ?, ?, ?, ?)',
            [idUsuario, tipo, titulo, arquivo, observacao || '']
        );

        res.status(201).json({
            id_documento: resultado.insertId,
            message: 'Documento cadastrado com sucesso'
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao cadastrar documento' });
    }
});

app.put('/documentos/:id', receberArquivo, async (req, res) => {
    try {
        const arquivoNovo = req.file ? `/uploads/${req.file.filename}` : null;

        const idUsuario = pegarIdUsuario(req, res);
        if (!idUsuario) {
            apagarArquivo(arquivoNovo);
            return;
        }

        const { id } = req.params;
        const { tipo, titulo, observacao } = req.body;

        const [documentos] = await db.query(
            'SELECT arquivo FROM documentos WHERE id_documento = ? AND id_usuario = ?',
            [id, idUsuario]
        );

        if (documentos.length === 0) {
            apagarArquivo(arquivoNovo);
            return res.status(404).json({
                message: 'Documento não encontrado'
            });
        }

        const arquivoAntigo = documentos[0].arquivo;
        const arquivo = arquivoNovo || arquivoAntigo;

        await db.query(
            'UPDATE documentos SET tipo = ?, titulo = ?, arquivo = ?, observacao = ? WHERE id_documento = ? AND id_usuario = ?',
            [tipo, titulo, arquivo, observacao || '', id, idUsuario]
        );

        if (arquivoNovo) apagarArquivo(arquivoAntigo);

        res.json({ message: 'Documento atualizado com sucesso' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao atualizar documento' });
    }
});

app.delete('/documentos/:id', async (req, res) => {
    try {
        const idUsuario = pegarIdUsuario(req, res);
        if (!idUsuario) return;

        const { id } = req.params;

        const [documentos] = await db.query(
            'SELECT arquivo FROM documentos WHERE id_documento = ? AND id_usuario = ?',
            [id, idUsuario]
        );

        if (documentos.length === 0) {
            return res.status(404).json({
                message: 'Documento não encontrado'
            });
        }

        await db.query(
            'DELETE FROM documentos WHERE id_documento = ? AND id_usuario = ?',
            [id, idUsuario]
        );

        apagarArquivo(documentos[0].arquivo);

        res.json({ message: 'Documento excluído com sucesso' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao excluir documento' });
    }
});


app.get('/consultas', async (req, res) => {
    try {
        const idUsuario = pegarIdUsuario(req, res);
        if (!idUsuario) return;

        const [consultas] = await db.query(
            'SELECT * FROM consulta WHERE id_usuario = ?',
            [idUsuario]
        );

        res.json(consultas);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao listar consultas' });
    }
});

app.post('/consultas', async (req, res) => {
    try {
        const idUsuario = pegarIdUsuario(req, res);
        if (!idUsuario) return;

        const { dt_hora, especialidade, local_consulta, observacao } = req.body;

        const [resultado] = await db.query(
            'INSERT INTO consulta (id_usuario, dt_hora, especialidade, local_consulta, observacao) VALUES (?, ?, ?, ?, ?)',
            [idUsuario, dt_hora, especialidade, local_consulta, observacao || '']
        );

        res.status(201).json({
            id_consulta: resultado.insertId,
            message: 'Consulta cadastrada com sucesso'
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao cadastrar consulta' });
    }
});

app.put('/consultas/:id', async (req, res) => {
    try {
        const idUsuario = pegarIdUsuario(req, res);
        if (!idUsuario) return;

        const { id } = req.params;
        const { dt_hora, especialidade, local_consulta, observacao } = req.body;

        const [resultado] = await db.query(
            'UPDATE consulta SET dt_hora = ?, especialidade = ?, local_consulta = ?, observacao = ? WHERE id_consulta = ? AND id_usuario = ?',
            [dt_hora, especialidade, local_consulta, observacao || '', id, idUsuario]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                message: 'Consulta não encontrada'
            });
        }

        res.json({ message: 'Consulta atualizada com sucesso' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao atualizar consulta' });
    }
});

app.delete('/consultas/:id', async (req, res) => {
    try {
        const idUsuario = pegarIdUsuario(req, res);
        if (!idUsuario) return;

        const { id } = req.params;

        const [resultado] = await db.query(
            'DELETE FROM consulta WHERE id_consulta = ? AND id_usuario = ?',
            [id, idUsuario]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                message: 'Consulta não encontrada'
            });
        }

        res.json({ message: 'Consulta excluída com sucesso' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao excluir consulta' });
    }
});


app.listen (port, () => {
    console.log(`Server rodando em http://localhost:${port}`);
})

// AQUI
const bcrypt = require('bcrypt');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

function pegarIdUsuario(req, res) {
    const idUsuario = req.query.id_usuario;

    if (!idUsuario) {
        res.status(400).json({ message: 'Usuário não informado' });
        return null;
    }

    return idUsuario;
}

const pastaUploads = path.join(__dirname, '..', 'uploads');

const armazenamento = multer.diskStorage({
    destination: pastaUploads,
    filename: (req, file, cb) => {
        const extensao = path.extname(file.originalname).toLowerCase();
        cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${extensao}`);
    }
});

const upload = multer({
    storage: armazenamento,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const tiposAceitos = ['image/jpeg', 'image/png', 'application/pdf'];

        if (tiposAceitos.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('TIPO_INVALIDO'));
        }
    }
});

function receberArquivo(req, res, next) {
    upload.single('arquivo')(req, res, next);
}

function apagarArquivo(caminho) {
    if (!caminho || !caminho.startsWith('/uploads/')) return;
    fs.unlink(path.join(pastaUploads, path.basename(caminho)), () => {});
}

app.use('/uploads', express.static(pastaUploads));

const uploadFoto = multer({
    storage: armazenamento,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const tiposAceitos = ['image/jpeg', 'image/png', 'image/webp'];

        if (tiposAceitos.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('FOTO_INVALIDA'));
        }
    }
});

app.put('/usuario/:id/foto', uploadFoto.single('foto'), async (req, res) => {
    try {
        const { id } = req.params;

        if (!req.file) {
            return res.status(400).json({ message: 'Escolha uma foto' });
        }

        const foto = `/uploads/${req.file.filename}`;

        const [usuarios] = await db.query(
            'SELECT foto FROM usuarios WHERE id_usuario = ?',
            [id]
        );

        if (usuarios.length === 0) {
            apagarArquivo(foto);
            return res.status(404).json({ message: 'Usuário não encontrado' });
        }

        const fotoAntiga = usuarios[0].foto;

        await db.query(
            'UPDATE usuarios SET foto = ? WHERE id_usuario = ?',
            [foto, id]
        );

        apagarArquivo(fotoAntiga);

        res.json({ foto, message: 'Foto atualizada com sucesso' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao atualizar foto' });
    }
});

app.put('/usuario/:id/senha', async (req, res) => {
    try {
        const { id } = req.params;
        const { senhaAtual, senhaNova } = req.body;

        if (!senhaAtual || !senhaNova) {
            return res.status(400).json({ message: 'Preencha a senha atual e a nova senha' });
        }

        const [usuarios] = await db.query(
            'SELECT senha FROM usuarios WHERE id_usuario = ?',
            [id]
        );

        if (usuarios.length === 0) {
            return res.status(404).json({ message: 'Usuário não encontrado' });
        }

        const senhaOk = await bcrypt.compare(senhaAtual, usuarios[0].senha);

        if (!senhaOk) {
            return res.status(401).json({ message: 'Senha atual incorreta' });
        }

        const senhaHash = await bcrypt.hash(senhaNova, 10);

        await db.query(
            'UPDATE usuarios SET senha = ? WHERE id_usuario = ?',
            [senhaHash, id]
        );

        res.json({ message: 'Senha alterada com sucesso' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao alterar senha' });
    }
});

app.use((error, req, res, next) => {
    if (error.message === 'FOTO_INVALIDA') {
        return res.status(400).json({ message: 'Envie uma foto JPG, PNG ou WEBP' });
    }

    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE' && req.path.endsWith('/foto')) {
        return res.status(400).json({ message: 'A foto pode ter no máximo 5 MB' });
    }

    next(error);
});

app.use((error, req, res, next) => {
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ message: 'O arquivo pode ter no máximo 10 MB' });
    }

    if (error.message === 'TIPO_INVALIDO') {
        return res.status(400).json({ message: 'Envie uma imagem JPG ou PNG, ou um PDF' });
    }


    console.error(error);
    res.status(500).json({ message: 'Erro no servidor' });
});

function lerPermissoes(texto) {
    return String(texto || '').split(',').map((item) => item.trim()).filter(Boolean);
}

function lerIds(lista) {
    if (!Array.isArray(lista)) return [];
    return [...new Set(lista.map(Number).filter((numero) => Number.isInteger(numero) && numero > 0))];
}

async function idsDoUsuario(tabela, coluna, ids, idUsuario) {
    if (ids.length === 0) return [];
    const [linhas] = await db.query(
        `SELECT ${coluna} AS id FROM ${tabela} WHERE id_usuario = ? AND ${coluna} IN (?)`,
        [idUsuario, ids]
    );
    return linhas.map((linha) => linha.id);
}

async function contarItens(vinculos) {
    if (vinculos.length === 0) return vinculos;

    const [itens] = await db.query(
        'SELECT id_vinculo, tipo, id_registro FROM vinculo_itens WHERE id_vinculo IN (?)',
        [vinculos.map((vinculo) => vinculo.id_vinculo)]
    );

    return vinculos.map((vinculo) => {
        const meus = itens.filter((item) => item.id_vinculo === vinculo.id_vinculo);
        return {
            ...vinculo,
            documentosEscolhidos: meus.filter((item) => item.tipo === 'documento').map((item) => item.id_registro),
            consultasEscolhidas: meus.filter((item) => item.tipo === 'consulta').map((item) => item.id_registro)
        };
    });
}

app.get('/vinculos', async (req, res) => {
    try {
        const idUsuario = pegarIdUsuario(req, res);
        if (!idUsuario) return;

        const [compartilhoCom] = await db.query(
            `SELECT v.id_vinculo, v.parentesco, v.permissoes, u.nome, u.email
             FROM vinculo_familiar v
             JOIN usuarios u ON u.id_usuario = v.id_familiar
             WHERE v.id_usuario = ?`,
            [idUsuario]
        );

        const [compartilhamComigo] = await db.query(
            `SELECT v.id_vinculo, v.parentesco, v.permissoes, u.nome, u.email
             FROM vinculo_familiar v
             JOIN usuarios u ON u.id_usuario = v.id_usuario
             WHERE v.id_familiar = ?`,
            [idUsuario]
        );

        res.json({
            compartilhoCom: await contarItens(compartilhoCom),
            compartilhamComigo: await contarItens(compartilhamComigo)
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao listar familiares' });
    }
});

app.post('/vinculos', async (req, res) => {
    try {
        const idUsuario = pegarIdUsuario(req, res);
        if (!idUsuario) return;

        const { email, parentesco, permissoes } = req.body;
        const listaPermissoes = lerPermissoes(permissoes).filter((item) => ['documentos', 'consultas'].includes(item));

        const documentos = listaPermissoes.includes('documentos')
            ? []
            : await idsDoUsuario('documentos', 'id_documento', lerIds(req.body.documentos), idUsuario);
        const consultas = listaPermissoes.includes('consultas')
            ? []
            : await idsDoUsuario('consulta', 'id_consulta', lerIds(req.body.consultas), idUsuario);

        if (!email || !parentesco) {
            return res.status(400).json({ message: 'Informe o e-mail e o parentesco' });
        }

        if (listaPermissoes.length === 0 && documentos.length === 0 && consultas.length === 0) {
            return res.status(400).json({ message: 'Escolha pelo menos um documento ou consulta para compartilhar' });
        }

        const [usuarios] = await db.query(
            'SELECT id_usuario FROM usuarios WHERE email = ?',
            [email.trim()]
        );

        if (usuarios.length === 0) {
            return res.status(404).json({ message: 'Nenhuma conta EasyCare com esse e-mail' });
        }

        const idFamiliar = usuarios[0].id_usuario;

        if (String(idFamiliar) === String(idUsuario)) {
            return res.status(400).json({ message: 'Você não pode compartilhar com você mesmo' });
        }

        const [existentes] = await db.query(
            'SELECT id_vinculo FROM vinculo_familiar WHERE id_usuario = ? AND id_familiar = ?',
            [idUsuario, idFamiliar]
        );

        let idVinculo;
        let mensagem;

        if (existentes.length > 0) {
            idVinculo = existentes[0].id_vinculo;
            await db.query(
                'UPDATE vinculo_familiar SET parentesco = ?, permissoes = ? WHERE id_vinculo = ?',
                [parentesco, listaPermissoes.join(','), idVinculo]
            );
            await db.query('DELETE FROM vinculo_itens WHERE id_vinculo = ?', [idVinculo]);
            mensagem = 'Compartilhamento atualizado';
        } else {
            const [resultado] = await db.query(
                'INSERT INTO vinculo_familiar (id_usuario, id_familiar, parentesco, permissoes) VALUES (?, ?, ?, ?)',
                [idUsuario, idFamiliar, parentesco, listaPermissoes.join(',')]
            );
            idVinculo = resultado.insertId;
            mensagem = 'Dados compartilhados com sucesso';
        }

        const itens = [
            ...documentos.map((id) => [idVinculo, 'documento', id]),
            ...consultas.map((id) => [idVinculo, 'consulta', id])
        ];

        if (itens.length > 0) {
            await db.query('INSERT INTO vinculo_itens (id_vinculo, tipo, id_registro) VALUES ?', [itens]);
        }

        res.status(existentes.length > 0 ? 200 : 201).json({ message: mensagem });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao compartilhar dados' });
    }
});

app.delete('/vinculos/:id', async (req, res) => {
    try {
        const idUsuario = pegarIdUsuario(req, res);
        if (!idUsuario) return;

        const [resultado] = await db.query(
            'DELETE FROM vinculo_familiar WHERE id_vinculo = ? AND (id_usuario = ? OR id_familiar = ?)',
            [req.params.id, idUsuario, idUsuario]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({ message: 'Compartilhamento não encontrado' });
        }

        res.json({ message: 'Compartilhamento removido' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao remover compartilhamento' });
    }
});

app.get('/vinculos/:id/dados', async (req, res) => {
    try {
        const idUsuario = pegarIdUsuario(req, res);
        if (!idUsuario) return;

        const [vinculos] = await db.query(
            `SELECT v.id_usuario, v.parentesco, v.permissoes, u.nome
             FROM vinculo_familiar v
             JOIN usuarios u ON u.id_usuario = v.id_usuario
             WHERE v.id_vinculo = ? AND v.id_familiar = ?`,
            [req.params.id, idUsuario]
        );

        if (vinculos.length === 0) {
            return res.status(404).json({ message: 'Você não tem acesso a esses dados' });
        }

        const vinculo = vinculos[0];
        const permissoes = lerPermissoes(vinculo.permissoes);
        const resposta = { nome: vinculo.nome, parentesco: vinculo.parentesco, permissoes };

        const [itens] = await db.query(
            'SELECT tipo, id_registro FROM vinculo_itens WHERE id_vinculo = ?',
            [req.params.id]
        );
        const documentosEscolhidos = itens.filter((item) => item.tipo === 'documento').map((item) => item.id_registro);
        const consultasEscolhidas = itens.filter((item) => item.tipo === 'consulta').map((item) => item.id_registro);

        const camposDocumento = 'SELECT id_documento, tipo, titulo, arquivo, observacao, data_documentos FROM documentos WHERE id_usuario = ?';
        if (permissoes.includes('documentos')) {
            const [documentos] = await db.query(camposDocumento, [vinculo.id_usuario]);
            resposta.documentos = documentos;
        } else if (documentosEscolhidos.length > 0) {
            const [documentos] = await db.query(`${camposDocumento} AND id_documento IN (?)`, [vinculo.id_usuario, documentosEscolhidos]);
            resposta.documentos = documentos;
        }

        const camposConsulta = 'SELECT id_consulta, dt_hora, especialidade, local_consulta, observacao FROM consulta WHERE id_usuario = ?';
        if (permissoes.includes('consultas')) {
            const [consultas] = await db.query(camposConsulta, [vinculo.id_usuario]);
            resposta.consultas = consultas;
        } else if (consultasEscolhidas.length > 0) {
            const [consultas] = await db.query(`${camposConsulta} AND id_consulta IN (?)`, [vinculo.id_usuario, consultasEscolhidas]);
            resposta.consultas = consultas;
        }

        res.json(resposta);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao buscar dados compartilhados' });
    }
});

const camposDependente = [
    'nome', 'sobrenome', 'cpf', 'email', 'data_nascimento', 'sexo', 'altura', 'peso',
    'tipo_sanguineo', 'endereco', 'medicamentos', 'doencas', 'sindrome', 'alergias'
];

function lerDependente(corpo) {
    return camposDependente.map((campo) => {
        const valor = corpo[campo];
        if (valor === undefined || valor === null || String(valor).trim() === '') return null;
        return String(valor).trim();
    });
}

async function acessoDependente(idDependente, idUsuario) {
    const [linhas] = await db.query(
        `SELECT d.*, IF(d.id_responsavel = ?, 'principal', 'compartilhado') AS papel
         FROM dependentes d
         LEFT JOIN dependente_responsaveis r ON r.id_dependente = d.id_dependente AND r.id_usuario = ?
         WHERE d.id_dependente = ? AND (d.id_responsavel = ? OR r.id_usuario IS NOT NULL)`,
        [idUsuario, idUsuario, idDependente, idUsuario]
    );
    return linhas[0] || null;
}

app.get('/dependentes', async (req, res) => {
    try {
        const idUsuario = pegarIdUsuario(req, res);
        if (!idUsuario) return;

        const [dependentes] = await db.query(
            `SELECT d.*, 'principal' AS papel FROM dependentes d WHERE d.id_responsavel = ?
             UNION
             SELECT d.*, 'compartilhado' AS papel FROM dependentes d
             JOIN dependente_responsaveis r ON r.id_dependente = d.id_dependente
             WHERE r.id_usuario = ?
             ORDER BY nome`,
            [idUsuario, idUsuario]
        );

        res.json(dependentes);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao listar dependentes' });
    }
});

app.get('/dependentes/:id', async (req, res) => {
    try {
        const idUsuario = pegarIdUsuario(req, res);
        if (!idUsuario) return;

        const dependente = await acessoDependente(req.params.id, idUsuario);
        if (!dependente) {
            return res.status(404).json({ message: 'Dependente não encontrado' });
        }

        const [responsaveis] = await db.query(
            `SELECT u.id_usuario, u.nome, u.email, 'principal' AS papel
             FROM usuarios u WHERE u.id_usuario = ?
             UNION
             SELECT u.id_usuario, u.nome, u.email, 'compartilhado' AS papel
             FROM dependente_responsaveis r JOIN usuarios u ON u.id_usuario = r.id_usuario
             WHERE r.id_dependente = ?`,
            [dependente.id_responsavel, req.params.id]
        );

        res.json({ ...dependente, responsaveis });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao buscar dependente' });
    }
});

app.post('/dependentes', async (req, res) => {
    try {
        const idUsuario = pegarIdUsuario(req, res);
        if (!idUsuario) return;

        if (!req.body.nome || !String(req.body.nome).trim()) {
            return res.status(400).json({ message: 'O nome é obrigatório' });
        }

        const valores = lerDependente(req.body);

        const [resultado] = await db.query(
            `INSERT INTO dependentes (id_responsavel, ${camposDependente.join(', ')})
             VALUES (?, ${camposDependente.map(() => '?').join(', ')})`,
            [idUsuario, ...valores]
        );

        res.status(201).json({ id_dependente: resultado.insertId, message: 'Dependente cadastrado com sucesso' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao cadastrar dependente' });
    }
});

app.put('/dependentes/:id', async (req, res) => {
    try {
        const idUsuario = pegarIdUsuario(req, res);
        if (!idUsuario) return;

        if (!req.body.nome || !String(req.body.nome).trim()) {
            return res.status(400).json({ message: 'O nome é obrigatório' });
        }

        const dependente = await acessoDependente(req.params.id, idUsuario);
        if (!dependente) {
            return res.status(404).json({ message: 'Dependente não encontrado' });
        }

        const valores = lerDependente(req.body);

        await db.query(
            `UPDATE dependentes SET ${camposDependente.map((campo) => `${campo} = ?`).join(', ')}
             WHERE id_dependente = ?`,
            [...valores, req.params.id]
        );

        res.json({ message: 'Dependente atualizado com sucesso' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao atualizar dependente' });
    }
});

app.delete('/dependentes/:id', async (req, res) => {
    try {
        const idUsuario = pegarIdUsuario(req, res);
        if (!idUsuario) return;

        const dependente = await acessoDependente(req.params.id, idUsuario);
        if (!dependente || dependente.papel !== 'principal') {
            return res.status(404).json({ message: 'Só o responsável principal pode excluir o dependente' });
        }

        const [documentos] = await db.query(
            'SELECT arquivo FROM documentos WHERE id_dependente = ?',
            [req.params.id]
        );

        await db.query('DELETE FROM documentos WHERE id_dependente = ?', [req.params.id]);
        await db.query('DELETE FROM dependentes WHERE id_dependente = ?', [req.params.id]);

        for (const documento of documentos) {
            apagarArquivo(documento.arquivo);
        }

        res.json({ message: 'Dependente excluído com sucesso' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao excluir dependente' });
    }
});

app.get('/dependentes/:id/documentos', async (req, res) => {
    try {
        const idUsuario = pegarIdUsuario(req, res);
        if (!idUsuario) return;

        const dependente = await acessoDependente(req.params.id, idUsuario);
        if (!dependente) {
            return res.status(404).json({ message: 'Dependente não encontrado' });
        }

        const [documentos] = await db.query(
            'SELECT id_documento, tipo, titulo, arquivo, observacao, data_documentos FROM documentos WHERE id_dependente = ? ORDER BY id_documento DESC',
            [req.params.id]
        );

        res.json(documentos);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao listar documentos do dependente' });
    }
});

app.post('/dependentes/:id/documentos', receberArquivo, async (req, res) => {
    const arquivo = req.file ? `/uploads/${req.file.filename}` : null;

    try {
        const idUsuario = pegarIdUsuario(req, res);
        if (!idUsuario) {
            apagarArquivo(arquivo);
            return;
        }

        const dependente = await acessoDependente(req.params.id, idUsuario);
        if (!dependente) {
            apagarArquivo(arquivo);
            return res.status(404).json({ message: 'Dependente não encontrado' });
        }

        const { tipo, titulo, observacao } = req.body;

        if (!tipo || !titulo || !arquivo) {
            apagarArquivo(arquivo);
            return res.status(400).json({ message: 'Preencha o título, o tipo e escolha o arquivo' });
        }

        const [resultado] = await db.query(
            'INSERT INTO documentos (id_usuario, id_dependente, tipo, titulo, arquivo, observacao) VALUES (NULL, ?, ?, ?, ?, ?)',
            [req.params.id, tipo, titulo, arquivo, observacao || '']
        );

        res.status(201).json({ id_documento: resultado.insertId, message: 'Documento cadastrado com sucesso' });

    } catch (error) {
        console.error(error);
        apagarArquivo(arquivo);
        res.status(500).json({ message: 'Erro ao cadastrar documento' });
    }
});

app.delete('/dependentes/:id/documentos/:idDocumento', async (req, res) => {
    try {
        const idUsuario = pegarIdUsuario(req, res);
        if (!idUsuario) return;

        const dependente = await acessoDependente(req.params.id, idUsuario);
        if (!dependente) {
            return res.status(404).json({ message: 'Dependente não encontrado' });
        }

        const [documentos] = await db.query(
            'SELECT arquivo FROM documentos WHERE id_documento = ? AND id_dependente = ?',
            [req.params.idDocumento, req.params.id]
        );

        if (documentos.length === 0) {
            return res.status(404).json({ message: 'Documento não encontrado' });
        }

        await db.query('DELETE FROM documentos WHERE id_documento = ?', [req.params.idDocumento]);
        apagarArquivo(documentos[0].arquivo);

        res.json({ message: 'Documento excluído com sucesso' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao excluir documento' });
    }
});

app.post('/dependentes/:id/responsaveis', async (req, res) => {
    try {
        const idUsuario = pegarIdUsuario(req, res);
        if (!idUsuario) return;

        const dependente = await acessoDependente(req.params.id, idUsuario);
        if (!dependente || dependente.papel !== 'principal') {
            return res.status(404).json({ message: 'Só o responsável principal pode adicionar outro responsável' });
        }

        const email = String(req.body.email || '').trim();
        if (!email) {
            return res.status(400).json({ message: 'Informe o e-mail do outro responsável' });
        }

        const [usuarios] = await db.query('SELECT id_usuario FROM usuarios WHERE email = ?', [email]);
        if (usuarios.length === 0) {
            return res.status(404).json({ message: 'Nenhuma conta EasyCare com esse e-mail' });
        }

        const idOutro = usuarios[0].id_usuario;
        if (String(idOutro) === String(dependente.id_responsavel)) {
            return res.status(400).json({ message: 'Você já é o responsável principal' });
        }

        await db.query(
            'INSERT IGNORE INTO dependente_responsaveis (id_dependente, id_usuario) VALUES (?, ?)',
            [req.params.id, idOutro]
        );

        res.status(201).json({ message: 'Outro responsável adicionado' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao adicionar responsável' });
    }
});

app.delete('/dependentes/:id/responsaveis/:idOutro', async (req, res) => {
    try {
        const idUsuario = pegarIdUsuario(req, res);
        if (!idUsuario) return;

        const dependente = await acessoDependente(req.params.id, idUsuario);
        const podeRemover = dependente && (dependente.papel === 'principal' || String(req.params.idOutro) === String(idUsuario));

        if (!podeRemover) {
            return res.status(404).json({ message: 'Responsável não encontrado' });
        }

        const [resultado] = await db.query(
            'DELETE FROM dependente_responsaveis WHERE id_dependente = ? AND id_usuario = ?',
            [req.params.id, req.params.idOutro]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({ message: 'Responsável não encontrado' });
        }

        res.json({ message: 'Responsável removido' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao remover responsável' });
    }
});

app.post('/dependentes/:id/transferir', async (req, res) => {
    const conexao = await db.getConnection();

    try {
        const idUsuario = pegarIdUsuario(req, res);
        if (!idUsuario) return;

        const dependente = await acessoDependente(req.params.id, idUsuario);
        if (!dependente || dependente.papel !== 'principal') {
            return res.status(404).json({ message: 'Só o responsável principal pode transferir a conta' });
        }

        const email = String(req.body.email || '').trim();
        const senha = String(req.body.senha || '');

        if (!email || senha.length < 6) {
            return res.status(400).json({ message: 'Informe o e-mail e uma senha com pelo menos 6 caracteres' });
        }

        const [existentes] = await conexao.query('SELECT id_usuario FROM usuarios WHERE email = ?', [email]);
        if (existentes.length > 0) {
            return res.status(409).json({ message: 'Esse e-mail já tem uma conta no EasyCare' });
        }

        const senhaHash = await bcrypt.hash(senha, 10);
        const camposCopiados = camposDependente.filter((campo) => !['nome', 'email'].includes(campo));

        await conexao.beginTransaction();

        const [resultado] = await conexao.query(
            `INSERT INTO usuarios (nome, email, senha, ${camposCopiados.join(', ')})
             VALUES (?, ?, ?, ${camposCopiados.map(() => '?').join(', ')})`,
            [dependente.nome, email, senhaHash, ...camposCopiados.map((campo) => dependente[campo])]
        );
        const idNovo = resultado.insertId;

        await conexao.query(
            'UPDATE documentos SET id_usuario = ?, id_dependente = NULL WHERE id_dependente = ?',
            [idNovo, req.params.id]
        );
        await conexao.query('DELETE FROM dependentes WHERE id_dependente = ?', [req.params.id]);

        await conexao.commit();

        res.json({ id_usuario: idNovo, message: `A conta de ${dependente.nome} agora é independente. Ele(a) já pode entrar com o e-mail ${email}.` });

    } catch (error) {
        await conexao.rollback().catch(() => {});
        console.error(error);
        res.status(500).json({ message: 'Erro ao transferir a conta' });
    } finally {
        conexao.release();
    }
});

const tiposLembrete = ['Vacina', 'Medicamento', 'Exame', 'Retorno', 'Outro'];

function lerLembrete(corpo) {
    const titulo = String(corpo.titulo || '').trim();
    const dataHora = String(corpo.data_hora || '').trim();
    const tipo = String(corpo.tipo || '').trim();
    const descricao = String(corpo.descricao || '').trim();

    if (!titulo || !dataHora || !tipo) return { erro: 'Título, data e tipo são obrigatórios' };
    if (!tiposLembrete.includes(tipo)) return { erro: 'Tipo de evento inválido' };

    return { valores: [titulo, dataHora, tipo, descricao || null] };
}

app.get('/lembretes', async (req, res) => {
    try {
        const idUsuario = pegarIdUsuario(req, res);
        if (!idUsuario) return;

        const [lembretes] = await db.query(
            'SELECT * FROM lembretes WHERE id_usuario = ? ORDER BY data_hora',
            [idUsuario]
        );

        res.json(lembretes);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao listar lembretes' });
    }
});

app.post('/lembretes', async (req, res) => {
    try {
        const idUsuario = pegarIdUsuario(req, res);
        if (!idUsuario) return;

        const lembrete = lerLembrete(req.body);
        if (lembrete.erro) {
            return res.status(400).json({ message: lembrete.erro });
        }

        const [resultado] = await db.query(
            'INSERT INTO lembretes (id_usuario, titulo, data_hora, tipo, descricao) VALUES (?, ?, ?, ?, ?)',
            [idUsuario, ...lembrete.valores]
        );

        res.status(201).json({ id_lembretes: resultado.insertId, message: 'Evento criado com sucesso' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao criar lembrete' });
    }
});

app.put('/lembretes/:id', async (req, res) => {
    try {
        const idUsuario = pegarIdUsuario(req, res);
        if (!idUsuario) return;

        const lembrete = lerLembrete(req.body);
        if (lembrete.erro) {
            return res.status(400).json({ message: lembrete.erro });
        }

        const [resultado] = await db.query(
            'UPDATE lembretes SET titulo = ?, data_hora = ?, tipo = ?, descricao = ? WHERE id_lembretes = ? AND id_usuario = ?',
            [...lembrete.valores, req.params.id, idUsuario]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({ message: 'Evento não encontrado' });
        }

        res.json({ message: 'Evento atualizado com sucesso' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao atualizar lembrete' });
    }
});

app.delete('/lembretes/:id', async (req, res) => {
    try {
        const idUsuario = pegarIdUsuario(req, res);
        if (!idUsuario) return;

        const [resultado] = await db.query(
            'DELETE FROM lembretes WHERE id_lembretes = ? AND id_usuario = ?',
            [req.params.id, idUsuario]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({ message: 'Evento não encontrado' });
        }

        res.json({ message: 'Evento excluído com sucesso' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao excluir lembrete' });
    }
});

const camposSaude = [
    'sobrenome', 'cpf', 'data_nascimento', 'sexo', 'altura', 'peso',
    'tipo_sanguineo', 'endereco', 'medicamentos', 'doencas', 'sindrome', 'alergias'
];

function valorOuNulo(valor) {
    if (valor === undefined || valor === null || String(valor).trim() === '') return null;
    return String(valor).trim();
}

app.get('/usuario/:id/dados', async (req, res) => {
    try {
        const [usuarios] = await db.query(
            `SELECT id_usuario, nome, email, foto, ${camposSaude.join(', ')} FROM usuarios WHERE id_usuario = ?`,
            [req.params.id]
        );

        if (usuarios.length === 0) {
            return res.status(404).json({ message: 'Usuário não encontrado' });
        }

        res.json(usuarios[0]);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao buscar seus dados' });
    }
});

app.put('/usuario/:id/dados', async (req, res) => {
    try {
        const nome = valorOuNulo(req.body.nome);
        const email = valorOuNulo(req.body.email);

        if (!nome || !email) {
            return res.status(400).json({ message: 'Nome e e-mail são obrigatórios' });
        }

        const [outros] = await db.query(
            'SELECT id_usuario FROM usuarios WHERE email = ? AND id_usuario <> ?',
            [email, req.params.id]
        );

        if (outros.length > 0) {
            return res.status(409).json({ message: 'Esse e-mail já é usado por outra conta' });
        }

        const valores = camposSaude.map((campo) => valorOuNulo(req.body[campo]));

        const [resultado] = await db.query(
            `UPDATE usuarios SET nome = ?, email = ?, ${camposSaude.map((campo) => `${campo} = ?`).join(', ')} WHERE id_usuario = ?`,
            [nome, email, ...valores, req.params.id]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({ message: 'Usuário não encontrado' });
        }

        res.json({ message: 'Seus dados foram salvos' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erro ao salvar seus dados' });
    }
});
