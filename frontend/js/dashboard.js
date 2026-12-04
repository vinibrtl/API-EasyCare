const API_URL = 'http://localhost:3000';

const totalDocumentos = document.getElementById('total-documentos');
const resumoConsultas = document.getElementById('resumo-consultas');
const resumoDocumentos = document.getElementById('resumo-documentos');
const mensagem = document.getElementById('mensagem');

async function carregarConsultas() {
    try {
        const resposta = await fetch(`${API_URL}/consultas?id_usuario=${idUsuarioLogado()}`);

        if (!resposta.ok) {
            throw new Error('Erro ao buscar consultas');
        }

        const consultas = await resposta.json();
        resumoConsultas.innerHTML = '';

        const proximas = consultas
            .filter((consulta) => dataSimples(consulta.dt_hora) >= hojeTexto())
            .sort((a, b) => dataSimples(a.dt_hora).localeCompare(dataSimples(b.dt_hora)));

        if (proximas.length === 0) {
            resumoConsultas.textContent = 'Nenhuma consulta marcada.';
            return proximas;
        }

        for (let i = 0; i < proximas.length && i < 4; i++) {
            resumoConsultas.appendChild(criarDiaConsulta(proximas[i]));
        }

        return proximas;
    } catch (erro) {
        console.error(erro);
        resumoConsultas.textContent = 'Não foi possível carregar as consultas.';
        return [];
    }
}

async function carregarDocumentos() {
    try {
        const resposta = await fetch(`${API_URL}/documentos?id_usuario=${idUsuarioLogado()}`);

        if (!resposta.ok) {
            throw new Error('Erro ao buscar documentos');
        }

        const documentos = await resposta.json();
        totalDocumentos.textContent = documentos.length;
        resumoDocumentos.innerHTML = '';

        if (documentos.length === 0) {
            const vazio = document.createElement('li');
            vazio.textContent = 'Nenhum documento cadastrado.';
            resumoDocumentos.appendChild(vazio);
            return;
        }

        const recentes = [...documentos].sort((a, b) => b.id_documento - a.id_documento);

        for (let i = 0; i < recentes.length && i < 4; i++) {
            resumoDocumentos.appendChild(criarLinhaDocumento(recentes[i]));
        }
    } catch (erro) {
        console.error(erro);
        totalDocumentos.textContent = '—';
        resumoDocumentos.textContent = 'Não foi possível carregar os documentos.';
    }
}

// AQUI
function idUsuarioLogado() {
  return localStorage.getItem('idUsuario');
}

if (!idUsuarioLogado()) {
  window.location.href = 'login.html';
}

function dataSimples(valor) {
  return String(valor).slice(0, 10);
}

function textoData(data) {
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
}

function hojeTexto() {
  return textoData(new Date());
}

function diasAte(texto) {
  const [ano, mes, dia] = texto.split('-').map(Number);
  const alvo = new Date(ano, mes - 1, dia);
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  return Math.round((alvo - hoje) / 86400000);
}

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

function criarSpan(classe, texto) {
  const span = document.createElement('span');
  span.className = classe;
  span.textContent = texto;
  return span;
}

function criarDiaConsulta(consulta) {
  const data = dataSimples(consulta.dt_hora);
  const [, mes, dia] = data.split('-');
  const dias = diasAte(data);

  const item = document.createElement('a');
  item.className = 'consulta-item';
  item.href = 'consultas.html';
  if (dias === 0) item.classList.add('hoje');

  const caixaData = document.createElement('span');
  caixaData.className = 'consulta-data';
  caixaData.appendChild(criarSpan('consulta-dia', dia));
  caixaData.appendChild(criarSpan('consulta-mes', MESES[Number(mes) - 1]));

  const info = document.createElement('span');
  info.className = 'consulta-info';
  info.appendChild(criarSpan('consulta-especialidade', consulta.especialidade));
  info.appendChild(criarSpan('consulta-local', consulta.local_consulta));

  item.appendChild(caixaData);
  item.appendChild(info);
  item.appendChild(criarSpan('consulta-quando', quandoCurto(dias)));
  return item;
}

function quandoCurto(dias) {
  if (dias === 0) return 'Hoje';
  if (dias === 1) return 'Amanhã';
  return `Em ${dias} dias`;
}

function criarLinhaDocumento(documento) {
  const linha = document.createElement('li');

  const extensao = String(documento.arquivo || '').split('.').pop().toUpperCase();
  const icone = criarSpan('documento-icone', ['PDF', 'JPG', 'JPEG', 'PNG'].includes(extensao) ? extensao.replace('JPEG', 'JPG') : 'DOC');
  icone.setAttribute('aria-hidden', 'true');
  linha.appendChild(icone);

  const textos = document.createElement('div');
  textos.className = 'documento-textos';
  const titulo = document.createElement('strong');
  titulo.textContent = documento.titulo;
  const detalhe = [documento.tipo];
  if (documento.data_documentos) detalhe.push(dataSimples(documento.data_documentos).split('-').reverse().join('/'));
  textos.appendChild(titulo);
  textos.appendChild(criarSpan('documento-detalhe', detalhe.join(' · ')));
  linha.appendChild(textos);

  if (documento.arquivo) {
    const abrir = document.createElement('a');
    abrir.href = documento.arquivo.startsWith('/uploads/') ? `${API_URL}${documento.arquivo}` : documento.arquivo;
    abrir.target = '_blank';
    abrir.rel = 'noopener noreferrer';
    abrir.textContent = 'Abrir';
    abrir.setAttribute('aria-label', `Abrir ${documento.titulo}`);
    linha.appendChild(abrir);
  }

  return linha;
}

function quandoFalta(dias, data) {
  if (dias === 0) return 'Hoje';
  if (dias === 1) return 'Amanhã';
  return `${data.split('-').reverse().slice(0, 2).join('/')} (em ${dias} dias)`;
}

async function buscarEventos() {
  try {
    const resposta = await fetch(`${API_URL}/lembretes?id_usuario=${idUsuarioLogado()}`);
    if (!resposta.ok) throw new Error('Erro ao buscar eventos');
    return await resposta.json();
  } catch (erro) {
    console.error(erro);
    return [];
  }
}

function montarLembretes(consultas, eventos) {
  const itens = [];

  for (const consulta of consultas) {
    const data = dataSimples(consulta.dt_hora);
    itens.push({ data, tipo: 'consulta', texto: `Consulta de ${consulta.especialidade} em ${consulta.local_consulta}` });
  }

  for (const evento of eventos) {
    const data = dataSimples(evento.data_hora);
    if (data < hojeTexto()) continue;
    itens.push({ data, tipo: 'evento', texto: `${evento.tipo}: ${evento.titulo}` });
  }

  const futuros = itens
    .map((item) => ({ ...item, dias: diasAte(item.data) }))
    .filter((item) => item.dias >= 0)
    .sort((a, b) => a.dias - b.dias);

  montarResumoHoje(futuros);

  const proximos = futuros.filter((item) => item.dias <= 14).slice(0, 6);
  const lista = document.getElementById('lista-lembretes');
  lista.innerHTML = '';

  if (proximos.length === 0) {
    const vazio = document.createElement('li');
    vazio.className = 'vazio';
    vazio.textContent = 'Nada marcado nos próximos 14 dias.';
    lista.appendChild(vazio);
    return;
  }

  for (const item of proximos) {
    const linha = document.createElement('li');
    linha.className = item.tipo;
    if (item.dias === 0) linha.classList.add('hoje');
    const quando = document.createElement('strong');
    quando.textContent = quandoFalta(item.dias, item.data);
    linha.appendChild(quando);
    linha.appendChild(criarSpan('linha-texto', item.texto));
    lista.appendChild(linha);
  }
}

function montarResumoHoje(futuros) {
  const resumo = document.getElementById('resumo-hoje');
  const deHoje = futuros.filter((item) => item.dias === 0);

  if (deHoje.length === 1) {
    resumo.textContent = `Hoje você tem: ${deHoje[0].texto}.`;
  } else if (deHoje.length > 1) {
    resumo.textContent = `Hoje você tem ${deHoje.length} compromissos. Confira a lista abaixo.`;
  } else if (futuros.length > 0) {
    resumo.textContent = `Nada para hoje. O próximo é ${quandoFalta(futuros[0].dias, futuros[0].data).toLowerCase()}: ${futuros[0].texto}.`;
  } else {
    resumo.textContent = 'Você não tem nada marcado. Que tal organizar sua agenda?';
  }
}

async function carregarNome() {
  const dataHoje = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  document.getElementById('data-hoje').textContent = dataHoje.charAt(0).toUpperCase() + dataHoje.slice(1);

  try {
    const resposta = await fetch(`${API_URL}/usuario/${idUsuarioLogado()}`);
    if (!resposta.ok) throw new Error('Erro ao buscar usuário');
    const usuario = await resposta.json();
    const primeiroNome = String(usuario.nome || '').trim().split(' ')[0];
    if (primeiroNome) {
      document.getElementById('boas-vindas').textContent = `Seja bem-vindo, ${primeiroNome}!`;
    }
  } catch (erro) {
    console.error(erro);
  }
}

async function carregarPainel() {
  carregarNome();
  carregarDocumentos();
  const [consultas, eventos] = await Promise.all([carregarConsultas(), buscarEventos()]);
  montarLembretes(consultas, eventos);
}

carregarPainel();
