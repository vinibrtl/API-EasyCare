const API_URL = 'http://localhost:3000';

const formulario = document.getElementById('form-documento');
const campoTitulo = document.getElementById('titulo');
const campoTipo = document.getElementById('tipo');
const campoArquivo = document.getElementById('arquivo');
const campoObservacao = document.getElementById('observacao');
const listaDocumentos = document.getElementById('lista-documentos');
const mensagem = document.getElementById('mensagem');
const botaoSalvar = document.getElementById('salvar');
const botaoCancelar = document.getElementById('cancelar');
const tituloFormulario = document.getElementById('titulo-form');

let idEdicao = null;

function mostrarMensagem(texto) {
  mensagem.textContent = texto;
}

function limparFormulario() {
  formulario.reset();
  idEdicao = null;
  campoArquivo.required = true;
  tituloFormulario.textContent = 'Novo documento';
  botaoSalvar.textContent = 'Salvar documento';
  fecharFormulario();
}

async function listarDocumentos() {
  try {
    const resposta = await fetch(`${API_URL}/documentos?id_usuario=${idUsuarioLogado()}`);
    if (!resposta.ok) throw new Error('Erro ao listar documentos');
    const documentos = await resposta.json();
    listaDocumentos.innerHTML = '';

    if (documentos.length === 0) {
      listaDocumentos.textContent = 'Nenhum documento cadastrado.';
      return;
    }

    for (const documento of documentos) {
      const card = document.createElement('article');
      card.classList.add('documento');

      const titulo = document.createElement('h3');
      titulo.textContent = documento.titulo;
      const tipo = document.createElement('p');
      tipo.textContent = `Tipo: ${documento.tipo}`;
      const observacao = document.createElement('p');
      observacao.textContent = `Observações: ${documento.observacao || 'Nenhuma'}`;
      const link = document.createElement('a');
      link.textContent = 'Abrir documento';
      link.href = enderecoDoArquivo(documento.arquivo);
      link.target = '_blank';
      link.rel = 'noopener noreferrer';

      adicionarMiniatura(card, documento);

      const acoes = document.createElement('div');
      acoes.classList.add('acoes');
      const botaoEditar = document.createElement('button');
      botaoEditar.textContent = 'Editar';
      botaoEditar.classList.add('secundario');
      botaoEditar.addEventListener('click', () => editarDocumento(documento));
      const botaoExcluir = document.createElement('button');
      botaoExcluir.textContent = 'Excluir';
      botaoExcluir.classList.add('excluir');
      botaoExcluir.addEventListener('click', () => excluirDocumento(documento.id_documento));

      acoes.appendChild(botaoEditar);
      acoes.appendChild(botaoExcluir);
      card.appendChild(titulo);
      card.appendChild(tipo);
      card.appendChild(observacao);
      card.appendChild(link);
      card.appendChild(acoes);
      listaDocumentos.appendChild(card);
    }
  } catch (erro) {
    console.error(erro);
    mostrarMensagem('Erro ao carregar documentos.');
  }
}

function editarDocumento(documento) {
  idEdicao = documento.id_documento;
  campoTitulo.value = documento.titulo;
  campoTipo.value = documento.tipo;
  campoArquivo.value = '';
  campoArquivo.required = false;
  campoObservacao.value = documento.observacao || '';
  tituloFormulario.textContent = 'Editar documento';
  botaoSalvar.textContent = 'Atualizar documento';
  abrirFormulario();
}

async function salvarDocumento(evento) {
  evento.preventDefault();
  const dados = new FormData();
  dados.append('titulo', campoTitulo.value.trim());
  dados.append('tipo', campoTipo.value);
  dados.append('observacao', campoObservacao.value.trim());

  if (campoArquivo.files.length > 0) {
    dados.append('arquivo', campoArquivo.files[0]);
  }

  let url = `${API_URL}/documentos?id_usuario=${idUsuarioLogado()}`;
  let metodo = 'POST';
  if (idEdicao !== null) {
    url = `${API_URL}/documentos/${idEdicao}?id_usuario=${idUsuarioLogado()}`;
    metodo = 'PUT';
  }

  try {
    const resposta = await fetch(url, {
      method: metodo,
      body: dados
    });
    const resultado = await resposta.json();
    if (!resposta.ok) throw new Error(resultado.message || 'Erro ao salvar documento.');
    limparFormulario();
    await listarDocumentos();
    mostrarMensagem('Documento salvo com sucesso!');
  } catch (erro) {
    console.error(erro);
    mostrarMensagem(erro.message);
  }
}

async function excluirDocumento(id) {
  if (!confirm('Deseja excluir este documento?')) return;
  try {
    const resposta = await fetch(`${API_URL}/documentos/${id}?id_usuario=${idUsuarioLogado()}`, {method: 'DELETE'});
    if (!resposta.ok) throw new Error('Erro ao excluir documento');
    limparFormulario();
    await listarDocumentos();
    mostrarMensagem('Documento excluído com sucesso!');
  } catch (erro) {
    console.error(erro);
    mostrarMensagem('Erro ao excluir documento.');
  }
}

formulario.addEventListener('submit', salvarDocumento);
botaoCancelar.addEventListener('click', limparFormulario);
listarDocumentos();

// AQUI
function idUsuarioLogado() {
  return localStorage.getItem('idUsuario');
}

if (!idUsuarioLogado()) {
  window.location.href = 'login.html';
}

function enderecoDoArquivo(arquivo) {
  if (arquivo.startsWith('/uploads/')) {
    return `${API_URL}${arquivo}`;
  }
  return arquivo;
}

function adicionarMiniatura(card, documento) {
  if (!/\.(png|jpe?g|gif|webp)$/i.test(documento.arquivo)) return;

  const miniatura = document.createElement('img');
  miniatura.src = enderecoDoArquivo(documento.arquivo);
  miniatura.alt = `Imagem do documento ${documento.titulo}`;
  miniatura.classList.add('miniatura');
  card.appendChild(miniatura);
}

const areaFormulario = document.getElementById('area-formulario');
const botaoNovo = document.getElementById('botao-novo');

function abrirFormulario() {
  areaFormulario.hidden = false;
  botaoNovo.setAttribute('aria-expanded', 'true');
  areaFormulario.scrollIntoView({ behavior: 'smooth', block: 'start' });
  campoTitulo.focus({ preventScroll: true });
}

function fecharFormulario() {
  areaFormulario.hidden = true;
  botaoNovo.setAttribute('aria-expanded', 'false');
}

botaoNovo.addEventListener('click', () => {
  if (!areaFormulario.hidden && idEdicao === null) {
    fecharFormulario();
    return;
  }
  limparFormulario();
  abrirFormulario();
});
