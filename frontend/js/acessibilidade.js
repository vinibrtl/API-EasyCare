// AQUI
const niveisTexto = [0.7, 0.8, 0.9, 1, 1.2, 1.4, 1.6, 1.8, 2, 2.25, 2.5];

function lerPreferencia(chave, padrao) {
  try {
    return localStorage.getItem(chave) || padrao;
  } catch (erro) {
    return padrao;
  }
}

function salvarPreferencia(chave, valor) {
  try {
    localStorage.setItem(chave, valor);
  } catch (erro) {}
}

let temaAtual = lerPreferencia('tema', 'claro');
let nivelAtual = Number(lerPreferencia('nivelTexto', '1'));
let contrasteAtual = lerPreferencia('contraste', 'normal');

if (!niveisTexto.includes(nivelAtual)) nivelAtual = 1;

function aplicarContraste() {
  document.documentElement.dataset.contraste = contrasteAtual;

  const botaoContraste = document.getElementById('acess-contraste');
  if (botaoContraste) {
    botaoContraste.setAttribute('aria-pressed', contrasteAtual === 'alto');
  }
}

function trocarContraste() {
  contrasteAtual = contrasteAtual === 'alto' ? 'normal' : 'alto';
  salvarPreferencia('contraste', contrasteAtual);
  aplicarContraste();
}

function aplicarTema() {
  document.documentElement.dataset.tema = temaAtual;

  const botaoTema = document.getElementById('acess-tema');
  if (botaoTema) {
    botaoTema.textContent = temaAtual === 'escuro' ? 'Modo claro' : 'Modo escuro';
    botaoTema.setAttribute('aria-pressed', temaAtual === 'escuro');
  }
}

function deveIgnorar(elemento) {
  return elemento.closest('.acess-barra, [vw], script, style, noscript, svg');
}

function ajustarFonte(elemento) {
  if (deveIgnorar(elemento)) return;

  if (!elemento.dataset.fonteOriginal) {
    const tamanhoAtual = parseFloat(getComputedStyle(elemento).fontSize);
    const pai = elemento.parentElement;
    let original = tamanhoAtual;

    if (pai && pai.dataset.fonteOriginal) {
      const tamanhoPai = parseFloat(getComputedStyle(pai).fontSize);
      if (tamanhoAtual === tamanhoPai) {
        original = Number(pai.dataset.fonteOriginal);
      }
    }

    elemento.dataset.fonteOriginal = original;
  }

  if (nivelAtual === 1) {
    elemento.style.fontSize = '';
  } else {
    elemento.style.fontSize = `${Number(elemento.dataset.fonteOriginal) * nivelAtual}px`;
  }
}

function ajustarFonteEmTudo(raiz) {
  ajustarFonte(raiz);
  for (const elemento of raiz.querySelectorAll('*')) {
    ajustarFonte(elemento);
  }
}

function aplicarTamanho() {
  if (!document.body) return;
  ajustarFonteEmTudo(document.body);
}

function observarNovosElementos() {
  const observador = new MutationObserver((mudancas) => {
    for (const mudanca of mudancas) {
      for (const no of mudanca.addedNodes) {
        if (no.nodeType === Node.ELEMENT_NODE) {
          ajustarFonteEmTudo(no);
        }
      }
    }
  });

  observador.observe(document.body, { childList: true, subtree: true });
}

function mudarTamanho(direcao) {
  let posicao = niveisTexto.indexOf(nivelAtual);

  if (direcao === 0) {
    posicao = niveisTexto.indexOf(1);
  } else {
    posicao = Math.min(Math.max(posicao + direcao, 0), niveisTexto.length - 1);
  }

  nivelAtual = niveisTexto[posicao];
  salvarPreferencia('nivelTexto', String(nivelAtual));
  aplicarTamanho();
}

function trocarTema() {
  temaAtual = temaAtual === 'escuro' ? 'claro' : 'escuro';
  salvarPreferencia('tema', temaAtual);
  aplicarTema();
}

function criarBarraAcessibilidade() {
  const barra = document.createElement('div');
  barra.className = 'acess-barra';
  barra.setAttribute('role', 'toolbar');
  barra.setAttribute('aria-label', 'Opções de acessibilidade');

  barra.innerHTML = `
    <button type="button" id="acess-diminuir" aria-label="Diminuir tamanho do texto">A-</button>
    <button type="button" id="acess-normal" aria-label="Tamanho normal do texto">A</button>
    <button type="button" id="acess-aumentar" aria-label="Aumentar tamanho do texto">A+</button>
    <button type="button" id="acess-tema" aria-pressed="false">Modo escuro</button>
    <button type="button" id="acess-contraste" aria-pressed="false">Alto contraste</button>
  `;

  document.body.appendChild(barra);

  document.getElementById('acess-diminuir').addEventListener('click', () => mudarTamanho(-1));
  document.getElementById('acess-normal').addEventListener('click', () => mudarTamanho(0));
  document.getElementById('acess-aumentar').addEventListener('click', () => mudarTamanho(1));
  document.getElementById('acess-tema').addEventListener('click', trocarTema);
  document.getElementById('acess-contraste').addEventListener('click', trocarContraste);

  aplicarTema();
  aplicarContraste();
  aplicarTamanho();
  observarNovosElementos();
}

aplicarTema();
aplicarContraste();

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', criarBarraAcessibilidade);
} else {
  criarBarraAcessibilidade();
}
