const db = require('./db');

const camposLivro = [
  'titulo', 'isbn', 'ano_publicacao', 'sinopse', 'numero_paginas', 'capa_url',
];
const relacoes = [
  { campo: 'autores', tabela: 'livro_autor', coluna: 'id_autor' },
  { campo: 'generos', tabela: 'livro_genero', coluna: 'id_genero' },
];
const camposAceites = [...camposLivro, 'autores', 'generos'];

function idValido(id) {
  return Number.isInteger(id) && id >= 1 && id <= 4294967295;
}

function isbn13Valido(valor) {
  if (typeof valor !== 'string') return null;

  const isbn = valor.replace(/[\s-]/g, '').toUpperCase();
  let base = isbn.slice(0, 12);

  if (/^\d{9}[\dX]$/.test(isbn)) {
    const soma = [...isbn].reduce((total, digito, i) => {
      return total + (digito === 'X' ? 10 : Number(digito)) * (10 - i);
    }, 0);

    if (soma % 11 !== 0) return null;
    base = '978' + isbn.slice(0, 9);
  } else if (!/^97[89]\d{10}$/.test(isbn)) {
    return null;
  }

  const soma = [...base].reduce((total, digito, i) => {
    return total + Number(digito) * (i % 2 === 0 ? 1 : 3);
  }, 0);
  const digitoFinal = (10 - soma % 10) % 10;
  const isbn13 = base + String(digitoFinal);
  return isbn.length === 10 || isbn === isbn13 ? isbn13 : null;
}

function validarLivro(dados, criar) {
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) {
    return 'Envia os dados do livro num objeto JSON.';
  }

  const campos = Object.keys(dados);
  if (!campos.length) return 'Envia pelo menos um campo do livro.';

  const desconhecido = campos.find((campo) => !camposAceites.includes(campo));
  if (desconhecido) return 'Campo desconhecido: ' + desconhecido + '.';

  if (criar && ['titulo', 'isbn', 'autores', 'generos'].some((campo) => !campos.includes(campo))) {
    return 'Indica o título, o ISBN, os autores e os géneros.';
  }

  if (campos.includes('titulo')) {
    if (typeof dados.titulo !== 'string' || !dados.titulo.trim() ||
        [...dados.titulo.trim()].length > 255) {
      return 'Indica um título com até 255 caracteres.';
    }
    dados.titulo = dados.titulo.trim();
  }

  if (campos.includes('isbn')) {
    dados.isbn = isbn13Valido(dados.isbn);
    if (!dados.isbn) return 'Indica um ISBN-10 ou ISBN-13 válido.';
  }

  for (const campo of ['ano_publicacao', 'numero_paginas']) {
    const valor = dados[campo];
    if (valor != null && (!Number.isInteger(valor) || valor < 1 || valor > 65535)) {
      return campo + ' deve ser um inteiro entre 1 e 65535 ou null.';
    }
  }

  if (dados.sinopse != null &&
      (typeof dados.sinopse !== 'string' || Buffer.byteLength(dados.sinopse, 'utf8') > 65535)) {
    return 'A sinopse deve ser texto com até 65535 bytes ou null.';
  }

  if (dados.capa_url != null) {
    const capa = typeof dados.capa_url === 'string' && URL.canParse(dados.capa_url)
      ? new URL(dados.capa_url)
      : null;

    if (!capa || !['http:', 'https:'].includes(capa.protocol) || dados.capa_url.length > 2048) {
      return 'Usa um URL HTTP ou HTTPS com até 2048 caracteres para a capa.';
    }
  }

  for (const { campo } of relacoes) {
    if (!campos.includes(campo)) continue;

    const ids = dados[campo];
    if (!Array.isArray(ids) || !ids.length || !ids.every(idValido)) {
      return 'Indica pelo menos um ID válido em ' + campo + '.';
    }
    dados[campo] = [...new Set(ids)];
  }

  return null;
}

async function guardarLivro(req, res, criar) {
  let id = criar ? null : Number(req.params.id);
  if (!criar && !idValido(id)) {
    return res.status(400).json({ mensagem: 'ID inválido.' });
  }

  const dados = req.body;
  const mensagem = validarLivro(dados, criar);
  if (mensagem) return res.status(400).json({ mensagem });

  let ligacao;

  try {
    ligacao = await db.getConnection();
    // O livro e as ligações aos autores e géneros são guardados em conjunto.
    await ligacao.beginTransaction();

    if (criar) {
      const [resultado] = await ligacao.execute(
        'INSERT INTO livro (titulo, isbn, ano_publicacao, sinopse, numero_paginas, capa_url) ' +
        'VALUES (?, ?, ?, ?, ?, ?)',
        camposLivro.map((campo) => dados[campo] ?? null)
      );
      id = resultado.insertId;
    } else {
      const [livros] = await ligacao.execute(
        'SELECT id_livro FROM livro WHERE id_livro = ? FOR UPDATE', [id]
      );

      if (!livros.length) {
        await ligacao.rollback();
        return res.status(404).json({ mensagem: 'Livro não encontrado.' });
      }

      const alterados = camposLivro.filter((campo) => Object.hasOwn(dados, campo));
      if (alterados.length) {
        const colunas = alterados.map((campo) => campo + ' = ?').join(', ');
        await ligacao.execute(
          'UPDATE livro SET ' + colunas + ' WHERE id_livro = ?',
          [...alterados.map((campo) => dados[campo]), id]
        );
      }
    }

    for (const { campo, tabela, coluna } of relacoes) {
      if (!Object.hasOwn(dados, campo)) continue;

      if (!criar) {
        await ligacao.execute('DELETE FROM ' + tabela + ' WHERE id_livro = ?', [id]);
      }
      for (const idAssociado of dados[campo]) {
        await ligacao.execute(
          'INSERT INTO ' + tabela + ' (id_livro, ' + coluna + ') VALUES (?, ?)',
          [id, idAssociado]
        );
      }
    }

    if (criar) {
      await ligacao.commit();
      return res.location('/api/livros/' + id).status(201).json({ id_livro: id });
    }

    const [[livro]] = await ligacao.execute(
      'SELECT id_livro, titulo, isbn, ano_publicacao, sinopse, numero_paginas, capa_url ' +
      'FROM livro WHERE id_livro = ?',
      [id]
    );
    for (const { campo, tabela, coluna } of relacoes) {
      const [registos] = await ligacao.execute(
        'SELECT ' + coluna + ' FROM ' + tabela + ' WHERE id_livro = ? ORDER BY ' + coluna,
        [id]
      );
      livro[campo] = registos.map((registo) => registo[coluna]);
    }

    await ligacao.commit();
    return res.json(livro);
  } catch (erro) {
    if (ligacao) {
      try {
        await ligacao.rollback();
      } catch {
        ligacao.destroy();
        ligacao = undefined;
      }
    }

    if (erro.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ mensagem: 'Já existe um livro com esse ISBN.' });
    }
    if (erro.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({ mensagem: 'Um dos autores ou géneros escolhidos não existe.' });
    }

    const acao = criar ? 'criar' : 'editar';
    console.error('Erro ao ' + acao + ' livro:', erro.message);
    return res.status(500).json({ mensagem: 'Não foi possível ' + acao + ' o livro.' });
  } finally {
    ligacao?.release();
  }
}

function criarLivro(req, res) {
  return guardarLivro(req, res, true);
}

function editarLivro(req, res) {
  return guardarLivro(req, res, false);
}

module.exports = { criarLivro, editarLivro };