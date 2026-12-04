// AQUI
const API_URL = 'http://localhost:3000';

const tituloMes = document.getElementById('titulo-mes');
const areaDias = document.getElementById('calendario-dias');
const listaProximas = document.getElementById('lista-proximas');
const listaLembretes = document.getElementById('lista-lembretes');
const mensagem = document.getElementById('mensagem');

const modal = document.getElementById('modal-agendar');
const formAgendar = document.getElementById('form-agendar');
const mensagemModal = document.getElementById('mensagem-modal');
const campoData = document.getElementById('agendar-data');
const campoTitulo = document.getElementById('agendar-titulo');
const rotuloTitulo = document.getElementById('rotulo-titulo');
const campoLocal = document.getElementById('agendar-local');
const campoTipo = document.getElementById('agendar-tipo');
const campoDescricao = document.getElementById('agendar-descricao');

const idUsuarioLogado = localStorage.getItem('idUsuario');
if (!idUsuarioLogado) {
  window.location.href = 'login.html';
}

const hoje = new Date();
let anoAtual = hoje.getFullYear();
let mesAtual = hoje.getMonth();
let consultas = [];
let lembretes = [];

function doisDigitos(numero) {
  return String(numero).padStart(2, '0');
}

function textoDaData(ano, mes, dia) {
  return `${ano}-${doisDigitos(mes + 1)}-${doisDigitos(dia)}`;
}

const hojeTexto = textoDaData(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());

function soData(valor) {
  return String(valor).slice(0, 10);
}

function formatarData(texto) {
  return texto.split('-').reverse().join('/');
}

function mostrarMensagem(texto, erro) {
  mensagem.textContent = texto;
  mensagem.classList.toggle('erro', Boolean(erro));
}

function criarTag(texto, classe, titulo, link) {
  const tag = document.createElement(link ? 'a' : 'span');
  tag.className = `tag-calendario ${classe}`;
  tag.textContent = texto;
  tag.title = titulo;
  if (link) tag.href = link;
  return tag;
}

function montarCalendario() {
  const primeiroDia = new Date(anoAtual, mesAtual, 1);
  const totalDias = new Date(anoAtual, mesAtual + 1, 0).getDate();
  const nomeMes = primeiroDia.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  tituloMes.textContent = nomeMes.charAt(0).toUpperCase() + nomeMes.slice(1);
  areaDias.innerHTML = '';

  for (let i = 0; i < primeiroDia.getDay(); i++) {
    const vazio = document.createElement('div');
    vazio.className = 'dia vazio';
    areaDias.appendChild(vazio);
  }

  for (let dia = 1; dia <= totalDias; dia++) {
    const dataTexto = textoDaData(anoAtual, mesAtual, dia);
    const consultasDoDia = consultas.filter((consulta) => soData(consulta.dt_hora) === dataTexto);
    const lembretesDoDia = lembretes.filter((lembrete) => soData(lembrete.data_hora) === dataTexto);

    const celula = document.createElement('div');
    celula.className = 'dia';
    if (dataTexto === hojeTexto) celula.classList.add('hoje');

    const marcar = document.createElement('button');
    marcar.type = 'button';
    marcar.className = 'numero-dia';
    marcar.textContent = dia;

    let descricao = `Agendar em ${dia} de ${nomeMes}`;
    const total = consultasDoDia.length + lembretesDoDia.length;
    if (total > 0) descricao += `. Já tem ${total} marcação(ões)`;
    marcar.setAttribute('aria-label', descricao);
    marcar.addEventListener('click', () => abrirModal(dataTexto));
    celula.appendChild(marcar);

    for (const consulta of consultasDoDia) {
      celula.appendChild(criarTag(consulta.especialidade, 'consulta', `${consulta.especialidade} - ${consulta.local_consulta}`, 'consultas.html'));
    }

    for (const lembrete of lembretesDoDia) {
      celula.appendChild(criarTag(lembrete.titulo, 'lembrete', `${lembrete.tipo}: ${lembrete.titulo}`));
    }

    celula.addEventListener('click', (evento) => {
      if (evento.target === celula) abrirModal(dataTexto);
    });

    areaDias.appendChild(celula);
  }
}

function criarLinhaLista(titulo, detalhe, acao) {
  const item = document.createElement('div');
  item.className = 'consulta-proxima';

  const textos = document.createElement('div');
  const cabecalho = document.createElement('h3');
  cabecalho.textContent = titulo;
  const paragrafo = document.createElement('p');
  paragrafo.textContent = detalhe;
  textos.appendChild(cabecalho);
  textos.appendChild(paragrafo);

  item.appendChild(textos);
  item.appendChild(acao);
  return item;
}

function montarProximas() {
  const proximas = consultas
    .filter((consulta) => soData(consulta.dt_hora) >= hojeTexto)
    .sort((a, b) => soData(a.dt_hora).localeCompare(soData(b.dt_hora)))
    .slice(0, 5);

  listaProximas.innerHTML = '';

  if (proximas.length === 0) {
    listaProximas.textContent = 'Nenhuma consulta marcada a partir de hoje.';
    return;
  }

  for (const consulta of proximas) {
    const link = document.createElement('a');
    link.className = 'botao secundario';
    link.href = 'consultas.html';
    link.textContent = 'Ver';

    listaProximas.appendChild(criarLinhaLista(
      consulta.especialidade,
      `${formatarData(soData(consulta.dt_hora))} - ${consulta.local_consulta}`,
      link
    ));
  }
}

function montarLembretes() {
  const proximos = lembretes
    .filter((lembrete) => soData(lembrete.data_hora) >= hojeTexto)
    .sort((a, b) => soData(a.data_hora).localeCompare(soData(b.data_hora)));

  listaLembretes.innerHTML = '';

  if (proximos.length === 0) {
    listaLembretes.textContent = 'Nenhum evento a partir de hoje.';
    return;
  }

  for (const lembrete of proximos) {
    const excluir = document.createElement('button');
    excluir.type = 'button';
    excluir.className = 'botao excluir';
    excluir.textContent = 'Excluir';
    excluir.setAttribute('aria-label', `Excluir evento ${lembrete.titulo}`);
    excluir.addEventListener('click', () => excluirLembrete(lembrete));

    let detalhe = `${formatarData(soData(lembrete.data_hora))} · ${lembrete.tipo}`;
    if (lembrete.descricao) detalhe += ` · ${lembrete.descricao}`;

    listaLembretes.appendChild(criarLinhaLista(lembrete.titulo, detalhe, excluir));
  }
}

async function buscar(caminho) {
  const resposta = await fetch(`${API_URL}${caminho}?id_usuario=${idUsuarioLogado}`);
  if (!resposta.ok) throw new Error(`Erro ao buscar ${caminho}`);
  return resposta.json();
}

async function carregarTudo() {
  try {
    [consultas, lembretes] = await Promise.all([buscar('/consultas'), buscar('/lembretes')]);
  } catch (erro) {
    console.error(erro);
    mostrarMensagem('Não foi possível carregar o calendário.', true);
  }

  montarCalendario();
  montarProximas();
  montarLembretes();
}

async function excluirLembrete(lembrete) {
  if (!confirm(`Excluir o evento "${lembrete.titulo}"?`)) return;

  try {
    const resposta = await fetch(`${API_URL}/lembretes/${lembrete.id_lembretes}?id_usuario=${idUsuarioLogado}`, {
      method: 'DELETE'
    });
    const resultado = await resposta.json();
    if (!resposta.ok) throw new Error(resultado.message || 'Erro ao excluir');

    mostrarMensagem(resultado.message);
    await carregarTudo();
  } catch (erro) {
    mostrarMensagem(erro.message, true);
  }
}

function tipoEscolhido() {
  return document.querySelector('input[name="marcar"]:checked').value;
}

function ajustarCampos() {
  const ehConsulta = tipoEscolhido() === 'consulta';
  rotuloTitulo.textContent = ehConsulta ? 'Especialidade' : 'Título';
  campoTitulo.placeholder = ehConsulta ? 'Ex.: Cardiologia' : 'Ex.: Vacina da gripe';
  document.getElementById('campo-local').hidden = !ehConsulta;
  document.getElementById('campo-tipo').hidden = ehConsulta;
  campoLocal.required = ehConsulta;
}

function abrirModal(dataTexto, tipo) {
  formAgendar.reset();
  campoData.value = dataTexto;
  if (tipo) document.querySelector(`input[name="marcar"][value="${tipo}"]`).checked = true;
  ajustarCampos();
  mensagemModal.textContent = '';
  modal.showModal();
  campoTitulo.focus();
}

for (const opcao of document.querySelectorAll('input[name="marcar"]')) {
  opcao.addEventListener('change', ajustarCampos);
}

document.getElementById('fechar-modal').addEventListener('click', () => modal.close());

modal.addEventListener('click', (evento) => {
  if (evento.target === modal) modal.close();
});

formAgendar.addEventListener('submit', async (evento) => {
  evento.preventDefault();

  const ehConsulta = tipoEscolhido() === 'consulta';
  const descricao = campoDescricao.value.trim();

  const caminho = ehConsulta ? '/consultas' : '/lembretes';
  const dados = ehConsulta
    ? {
        dt_hora: campoData.value,
        especialidade: campoTitulo.value.trim(),
        local_consulta: campoLocal.value.trim(),
        observacao: descricao
      }
    : {
        data_hora: campoData.value,
        titulo: campoTitulo.value.trim(),
        tipo: campoTipo.value,
        descricao
      };

  try {
    const resposta = await fetch(`${API_URL}${caminho}?id_usuario=${idUsuarioLogado}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dados)
    });
    const resultado = await resposta.json();
    if (!resposta.ok) throw new Error(resultado.message || 'Erro ao salvar');

    modal.close();
    mostrarMensagem(resultado.message);
    await carregarTudo();
  } catch (erro) {
    mensagemModal.textContent = erro.message;
    mensagemModal.classList.add('erro');
  }
});

document.getElementById('novo-lembrete').addEventListener('click', () => abrirModal(hojeTexto, 'lembrete'));

document.getElementById('mes-anterior').addEventListener('click', () => {
  mesAtual--;
  if (mesAtual < 0) {
    mesAtual = 11;
    anoAtual--;
  }
  montarCalendario();
});

document.getElementById('mes-seguinte').addEventListener('click', () => {
  mesAtual++;
  if (mesAtual > 11) {
    mesAtual = 0;
    anoAtual++;
  }
  montarCalendario();
});

document.getElementById('mes-atual').addEventListener('click', () => {
  anoAtual = hoje.getFullYear();
  mesAtual = hoje.getMonth();
  montarCalendario();
});

carregarTudo();
