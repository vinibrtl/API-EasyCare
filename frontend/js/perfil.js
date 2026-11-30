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

  const mensagem = document.getElementById('perfil-mensagem');

  try {
    const resposta = await fetch(`${URL_API}/usuario/${idUsuario}`);
    const usuario = await resposta.json();

    if (!resposta.ok) {
      throw new Error(usuario.message || 'Erro ao buscar usuário');
    }

    document.getElementById('perfil-nome').value = usuario.nome;
    document.getElementById('perfil-email').value = usuario.email;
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