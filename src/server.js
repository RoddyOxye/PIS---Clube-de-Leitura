const express = require('express');
const swaggerUI = require('swagger-ui-express');

const db = require('./db');
const { criarLivro, editarLivro } = require('./livros');
const swaggerDocument = require('./swagger');

const app = express();
const porta = 3000;
const host = '127.0.0.1';

app.use(express.json());

app.get('/api/estado', (req, res) => {
  res.json({ mensagem: 'API do Clube de Leitura a funcionar!' });
});

// Livros
app.get('/api/livros', async (req, res) => {
  try {
    const [livros] = await db.execute(
      'SELECT id_livro, titulo, isbn, ano_publicacao, capa_url FROM livro ORDER BY titulo'
    );
    return res.json(livros);
  } catch (erro) {
    console.error('Erro ao consultar livros:', erro.message);
    return res.status(500).json({ mensagem: 'Não foi possível carregar os livros.' });
  }
});

app.get('/api/livros/:id', async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(400).json({ mensagem: 'ID inválido.' });
  }

  try {
    const [livros] = await db.execute(
      `SELECT id_livro, titulo, isbn, ano_publicacao, sinopse, numero_paginas, capa_url
       FROM livro
       WHERE id_livro = ?`,
      [id]
    );

    if (livros.length === 0) {
      return res.status(404).json({ mensagem: 'Livro não encontrado.' });
    }

    return res.json(livros[0]);
  } catch (erro) {
    console.error('Erro ao consultar o livro:', erro.message);
    return res.status(500).json({ mensagem: 'Não foi possível carregar o livro.' });
  }
});

app.post('/api/livros', criarLivro);
app.patch('/api/livros/:id', editarLivro);

app.delete('/api/livros/:id', async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(400).json({ mensagem: 'ID inválido.' });
  }

  try {
    const [resultado] = await db.execute('DELETE FROM livro WHERE id_livro = ?', [id]);

    if (resultado.affectedRows === 0) {
      return res.status(404).json({ mensagem: 'Livro não encontrado.' });
    }

    return res.status(204).end();
  } catch (erro) {
    if (erro.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({
        mensagem: 'Não é possível apagar um livro associado a uma sessão.',
      });
    }

    console.error('Erro ao apagar o livro:', erro.message);
    return res.status(500).json({ mensagem: 'Não foi possível apagar o livro.' });
  }
});

// Autores
app.get('/api/autores', async (req, res) => {
  try {
    const [autores] = await db.execute('SELECT id_autor, nome FROM autor ORDER BY nome');
    return res.json(autores);
  } catch (erro) {
    console.error('Erro ao consultar autores:', erro.message);
    return res.status(500).json({ mensagem: 'Não foi possível carregar os autores.' });
  }
});

app.post('/api/autores', async (req, res) => {
  const nome = typeof req.body?.nome === 'string' ? req.body.nome.trim() : '';

  if (!nome || nome.length > 150) {
    return res.status(400).json({ mensagem: 'Indica um nome com até 150 caracteres.' });
  }

  try {
    const [resultado] = await db.execute('INSERT INTO autor (nome) VALUES (?)', [nome]);
    return res.status(201).json({ id_autor: resultado.insertId, nome });
  } catch (erro) {
    console.error('Erro ao criar autor:', erro.message);
    return res.status(500).json({ mensagem: 'Não foi possível criar o autor.' });
  }
});

app.patch('/api/autores/:id', async (req, res) => {
  const id = Number(req.params.id);
  const nome = typeof req.body?.nome === 'string' ? req.body.nome.trim() : '';

  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(400).json({ mensagem: 'ID inválido.' });
  }

  if (!nome || nome.length > 150) {
    return res.status(400).json({ mensagem: 'Indica um nome com até 150 caracteres.' });
  }

  try {
    await db.execute('UPDATE autor SET nome = ? WHERE id_autor = ?', [nome, id]);

    const [autores] = await db.execute(
      'SELECT id_autor, nome FROM autor WHERE id_autor = ?',
      [id]
    );

    if (autores.length === 0) {
      return res.status(404).json({ mensagem: 'Autor não encontrado.' });
    }

    return res.json(autores[0]);
  } catch (erro) {
    console.error('Erro ao editar autor:', erro.message);
    return res.status(500).json({ mensagem: 'Não foi possível editar o autor.' });
  }
});

app.delete('/api/autores/:id', async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(400).json({ mensagem: 'ID inválido.' });
  }

  try {
    const [resultado] = await db.execute('DELETE FROM autor WHERE id_autor = ?', [id]);

    if (resultado.affectedRows === 0) {
      return res.status(404).json({ mensagem: 'Autor não encontrado.' });
    }

    return res.status(204).end();
  } catch (erro) {
    if (erro.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ mensagem: 'Este autor está associado a um livro.' });
    }

    console.error('Erro ao apagar autor:', erro.message);
    return res.status(500).json({ mensagem: 'Não foi possível apagar o autor.' });
  }
});

// Géneros
app.get('/api/generos', async (req, res) => {
  try {
    const [generos] = await db.execute('SELECT id_genero, nome FROM genero ORDER BY nome');
    return res.json(generos);
  } catch (erro) {
    console.error('Erro ao consultar géneros:', erro.message);
    return res.status(500).json({ mensagem: 'Não foi possível carregar os géneros.' });
  }
});

app.post('/api/generos', async (req, res) => {
  const nome = typeof req.body?.nome === 'string' ? req.body.nome.trim() : '';

  if (!nome || nome.length > 100) {
    return res.status(400).json({ mensagem: 'Indica um nome com até 100 caracteres.' });
  }

  try {
    const [resultado] = await db.execute('INSERT INTO genero (nome) VALUES (?)', [nome]);
    return res.status(201).json({ id_genero: resultado.insertId, nome });
  } catch (erro) {
    if (erro.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ mensagem: 'Já existe um género com esse nome.' });
    }

    console.error('Erro ao criar género:', erro.message);
    return res.status(500).json({ mensagem: 'Não foi possível criar o género.' });
  }
});

app.patch('/api/generos/:id', async (req, res) => {
  const id = Number(req.params.id);
  const nome = typeof req.body?.nome === 'string' ? req.body.nome.trim() : '';

  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(400).json({ mensagem: 'ID inválido.' });
  }

  if (!nome || nome.length > 100) {
    return res.status(400).json({ mensagem: 'Indica um nome com até 100 caracteres.' });
  }

  try {
    await db.execute('UPDATE genero SET nome = ? WHERE id_genero = ?', [nome, id]);

    const [generos] = await db.execute(
      'SELECT id_genero, nome FROM genero WHERE id_genero = ?',
      [id]
    );

    if (generos.length === 0) {
      return res.status(404).json({ mensagem: 'Género não encontrado.' });
    }

    return res.json(generos[0]);
  } catch (erro) {
    if (erro.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ mensagem: 'Já existe um género com esse nome.' });
    }

    console.error('Erro ao editar género:', erro.message);
    return res.status(500).json({ mensagem: 'Não foi possível editar o género.' });
  }
});

app.delete('/api/generos/:id', async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(400).json({ mensagem: 'ID inválido.' });
  }

  try {
    const [resultado] = await db.execute('DELETE FROM genero WHERE id_genero = ?', [id]);

    if (resultado.affectedRows === 0) {
      return res.status(404).json({ mensagem: 'Género não encontrado.' });
    }

    return res.status(204).end();
  } catch (erro) {
    if (erro.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ mensagem: 'Este género está associado a um livro.' });
    }

    console.error('Erro ao apagar género:', erro.message);
    return res.status(500).json({ mensagem: 'Não foi possível apagar o género.' });
  }
});

app.use('/api-docs', swaggerUI.serve, swaggerUI.setup(swaggerDocument));

app.listen(porta, host, () => {
  console.log(`Servidor disponível em http://${host}:${porta}`);
});