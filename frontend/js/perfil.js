const URL_API = 'http://localhost:3000';

const botaoPerfil = document.getElementById('botao-perfil');

const idUsuario = localStorage.getItem('idUsuario');

botaoPerfil.addEventListener('click', async () => {
  if (document.getElementById('modal-perfil')) return;

  if (!idUsuario) {
    window.location.href = 'login.html';
    return;
  }

  const fundo = document.createElement('div');
  fundo.id = 'modal-perfil';
  fundo.className = 'perfil-fundo';

  fundo.innerHTML = `
    <div class="perfil-modal">
      <button type="button" id="perfil-fechar" class="perfil-fechar" title="Fechar">X</button>

      <h2>Minha conta</h2>

      <div class="perfil-conteudo">
        <div class="perfil-lado">
          <div class="perfil-foto">
            <img src="../../imgs/user.png" alt="Foto do usuário">
          </div>
          <button type="button" id="perfil-sair" class="perfil-botao">Sair</button>
        </div>

        <form id="perfil-form" class="perfil-campos">
          <label for="perfil-nome">Nome</label>
          <input type="text" id="perfil-nome" required>

          <label for="perfil-email">E-mail</label>
          <input type="email" id="perfil-email" required>

          <button type="submit" class="perfil-botao">Salvar</button>
          <p id="perfil-mensagem" class="perfil-mensagem"></p>
        </form>
      </div>
    </div>
  `;

  document.body.appendChild(fundo);
  montarFotoPerfil(fundo);
  montarTrocaSenha(fundo);
  montarLinkMeusDados(fundo);
  organizarModalPerfil(fundo);

  const mensagem = document.getElementById('perfil-mensagem');

  try {
    const resposta = await fetch(`${URL_API}/usuario/${idUsuario}`);
    const usuario = await resposta.json();

    if (!resposta.ok) {
      throw new Error(usuario.message || 'Erro ao buscar usuário');
    }

    document.getElementById('perfil-nome').value = usuario.nome;
    document.getElementById('perfil-email').value = usuario.email;
    mostrarFoto(usuario.foto);
  } catch (erro) {
    mensagem.textContent = erro.message;
    mensagem.className = 'perfil-mensagem erro';
  }

  document.getElementById('perfil-fechar').addEventListener('click', () => {
    fundo.remove();
  });

  fundo.addEventListener('click', (evento) => {
    if (evento.target === fundo) fundo.remove();
  });

  document.getElementById('perfil-form').addEventListener('submit', async (evento) => {
    evento.preventDefault();

    const dados = {
      nome: document.getElementById('perfil-nome').value.trim(),
      email: document.getElementById('perfil-email').value.trim(),
    };

    try {
      const resposta = await fetch(`${URL_API}/usuario/${idUsuario}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dados),
      });

      const resultado = await resposta.json();

      if (!resposta.ok) {
        throw new Error(resultado.message || 'Erro ao salvar');
      }

      mensagem.textContent = resultado.message;
      mensagem.className = 'perfil-mensagem sucesso';
    } catch (erro) {
      mensagem.textContent = erro.message;
      mensagem.className = 'perfil-mensagem erro';
    }
  });

  document.getElementById('perfil-sair').addEventListener('click', () => {
    localStorage.removeItem('idUsuario');
    window.location.href = 'login.html';
  });
});

// AQUI
function enderecoFoto(foto) {
  return `${URL_API}${foto}`;
}

function mostrarFoto(foto) {
  if (!foto) return;

  const imagens = [
    document.querySelector('#botao-perfil img'),
    document.querySelector('.perfil-foto img')
  ];

  for (const imagem of imagens) {
    if (!imagem) continue;
    imagem.src = enderecoFoto(foto);
    imagem.classList.add('com-foto');
  }
}

async function carregarFotoAvatar() {
  if (!idUsuario) return;

  try {
    const resposta = await fetch(`${URL_API}/usuario/${idUsuario}`);
    if (!resposta.ok) return;

    const usuario = await resposta.json();
    mostrarFoto(usuario.foto);
  } catch (erro) {
    console.error(erro);
  }
}

function mostrarAviso(elemento, texto, tipo) {
  elemento.textContent = texto;
  elemento.className = `perfil-mensagem ${tipo}`;
}

function montarFotoPerfil(fundo) {
  const areaFoto = fundo.querySelector('.perfil-foto');

  const campoFoto = document.createElement('input');
  campoFoto.type = 'file';
  campoFoto.id = 'perfil-foto-arquivo';
  campoFoto.accept = '.jpg,.jpeg,.png,.webp';
  campoFoto.hidden = true;

  const botaoFoto = document.createElement('button');
  botaoFoto.type = 'button';
  botaoFoto.className = 'perfil-botao perfil-botao-secundario';
  botaoFoto.textContent = 'Trocar foto';

  areaFoto.after(botaoFoto, campoFoto);

  botaoFoto.addEventListener('click', () => campoFoto.click());

  campoFoto.addEventListener('change', async () => {
    if (campoFoto.files.length === 0) return;

    const mensagem = document.getElementById('perfil-mensagem');
    const dados = new FormData();
    dados.append('foto', campoFoto.files[0]);

    try {
      const resposta = await fetch(`${URL_API}/usuario/${idUsuario}/foto`, {
        method: 'PUT',
        body: dados
      });

      const resultado = await resposta.json();

      if (!resposta.ok) {
        throw new Error(resultado.message || 'Erro ao enviar foto');
      }

      mostrarFoto(resultado.foto);
      mostrarAviso(mensagem, resultado.message, 'sucesso');
    } catch (erro) {
      mostrarAviso(mensagem, erro.message, 'erro');
    }

    campoFoto.value = '';
  });
}

function montarTrocaSenha(fundo) {
  const modal = fundo.querySelector('.perfil-modal');

  const botaoAbrir = document.createElement('button');
  botaoAbrir.type = 'button';
  botaoAbrir.className = 'perfil-botao perfil-botao-secundario perfil-abrir-senha';
  botaoAbrir.textContent = 'Alterar senha';
  botaoAbrir.setAttribute('aria-expanded', 'false');

  const formSenha = document.createElement('form');
  formSenha.id = 'perfil-senha-form';
  formSenha.className = 'perfil-campos perfil-senha';
  formSenha.hidden = true;
  formSenha.innerHTML = `
    <h3>Alterar senha</h3>

    <label for="perfil-senha-atual">Senha atual</label>
    <input type="password" id="perfil-senha-atual" autocomplete="current-password" required>

    <label for="perfil-senha-nova">Nova senha</label>
    <input type="password" id="perfil-senha-nova" autocomplete="new-password" required>

    <label for="perfil-senha-confirmar">Confirmar nova senha</label>
    <input type="password" id="perfil-senha-confirmar" autocomplete="new-password" required>

    <button type="submit" class="perfil-botao">Salvar nova senha</button>
    <p id="perfil-senha-mensagem" class="perfil-mensagem" role="alert"></p>
  `;

  modal.appendChild(botaoAbrir);
  modal.appendChild(formSenha);

  botaoAbrir.addEventListener('click', () => {
    formSenha.hidden = !formSenha.hidden;
    botaoAbrir.setAttribute('aria-expanded', String(!formSenha.hidden));

    if (!formSenha.hidden) {
      document.getElementById('perfil-senha-atual').focus();
    }
  });

  formSenha.addEventListener('submit', async (evento) => {
    evento.preventDefault();

    const mensagem = document.getElementById('perfil-senha-mensagem');
    const senhaAtual = document.getElementById('perfil-senha-atual').value;
    const senhaNova = document.getElementById('perfil-senha-nova').value;
    const confirmar = document.getElementById('perfil-senha-confirmar').value;

    if (senhaNova !== confirmar) {
      mostrarAviso(mensagem, 'A confirmação não é igual à nova senha', 'erro');
      return;
    }

    try {
      const resposta = await fetch(`${URL_API}/usuario/${idUsuario}/senha`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ senhaAtual, senhaNova })
      });

      const resultado = await resposta.json();

      if (!resposta.ok) {
        throw new Error(resultado.message || 'Erro ao alterar senha');
      }

      formSenha.reset();
      mostrarAviso(mensagem, resultado.message, 'sucesso');
    } catch (erro) {
      mostrarAviso(mensagem, erro.message, 'erro');
    }
  });
}

carregarFotoAvatar();

function montarLinkMeusDados(fundo) {
  const link = document.createElement('a');
  link.href = 'meusdados.html';
  link.className = 'perfil-botao perfil-botao-secundario perfil-link-dados';
  link.textContent = 'Meus dados de saúde';
  const sair = fundo.querySelector('#perfil-sair');
  sair.parentNode.insertBefore(link, sair);
}

function organizarModalPerfil(fundo) {
  const modal = fundo.querySelector('.perfil-modal');
  const titulo = modal.querySelector('h2');
  const fechar = modal.querySelector('#perfil-fechar');
  fechar.textContent = '×';
  fechar.setAttribute('aria-label', 'Fechar');

  const topo = document.createElement('div');
  topo.className = 'perfil-topo';
  modal.insertBefore(topo, modal.firstChild);
  topo.appendChild(titulo);
  topo.appendChild(fechar);

  fundo.querySelector('#perfil-form .perfil-botao').textContent = 'Salvar alterações';

  const rodape = document.createElement('div');
  rodape.className = 'perfil-rodape';
  rodape.appendChild(fundo.querySelector('.perfil-link-dados'));
  rodape.appendChild(fundo.querySelector('.perfil-abrir-senha'));
  rodape.appendChild(fundo.querySelector('#perfil-sair'));
  modal.insertBefore(rodape, fundo.querySelector('#perfil-senha-form'));
}
