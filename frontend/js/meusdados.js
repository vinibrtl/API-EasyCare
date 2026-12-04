// AQUI
const API_URL = 'http://localhost:3000';

const idUsuarioLogado = localStorage.getItem('idUsuario');
if (!idUsuarioLogado) {
  window.location.href = 'login.html';
}

const campos = [
  'nome', 'email', 'sobrenome', 'cpf', 'data_nascimento', 'sexo', 'altura', 'peso',
  'tipo_sanguineo', 'endereco', 'medicamentos', 'doencas', 'sindrome', 'alergias'
];

const formDados = document.getElementById('form-dados');
const mensagem = document.getElementById('mensagem');

function mostrarMensagem(texto, erro) {
  mensagem.textContent = texto;
  mensagem.classList.toggle('erro', Boolean(erro));
}

async function carregarDados() {
  try {
    const resposta = await fetch(`${API_URL}/usuario/${idUsuarioLogado}/dados`);
    const usuario = await resposta.json();
    if (!resposta.ok) throw new Error(usuario.message || 'Erro ao buscar seus dados');

    for (const campo of campos) {
      let valor = usuario[campo] || '';
      if (campo === 'data_nascimento' && valor) valor = String(valor).slice(0, 10);
      document.getElementById(campo).value = valor;
    }
  } catch (erro) {
    mostrarMensagem(erro.message, true);
  }
}

formDados.addEventListener('submit', async (evento) => {
  evento.preventDefault();

  const dados = {};
  for (const campo of campos) {
    dados[campo] = document.getElementById(campo).value.trim();
  }

  try {
    const resposta = await fetch(`${API_URL}/usuario/${idUsuarioLogado}/dados`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dados)
    });
    const resultado = await resposta.json();
    if (!resposta.ok) throw new Error(resultado.message || 'Erro ao salvar');

    mostrarMensagem(resultado.message);
  } catch (erro) {
    mostrarMensagem(erro.message, true);
  }
});

carregarDados();
