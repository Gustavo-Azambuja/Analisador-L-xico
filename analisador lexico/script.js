// Alfabeto
const alphabet = Array.from({ length: 26 }, (_, i) => String.fromCharCode(97 + i));

// Elementos DOM
const wordInput = document.getElementById('wordInput');
const addBtn = document.getElementById('addBtn');
const clearAllBtn = document.getElementById('clearAllBtn');
const searchInput = document.getElementById('searchInput');
const wordsUl = document.getElementById('wordsUl');
const transitionTable = document.getElementById('transitionTable');
const resultado = document.getElementById('resultado');

// Estruturas do autômato
const automato = {};
const estadoFinal = new Set();
let contadorEstados = 0;
const words = [];

// Inicializa tabela
function inicializarTabela() {
  const alfabeto = alphabet;
  let thead = '<tr><th>δ</th>';
  alfabeto.forEach(letra => thead += `<th>${letra}</th>`);
  thead += '</tr>';
  transitionTable.innerHTML = thead;
}

// Atualiza tabela
function atualizarTabela() {
  inicializarTabela();
  const alfabeto = alphabet;

  Object.keys(automato).forEach(estado => {
    let linha = `<tr><th>${estadoFinal.has(estado) ? '*' + estado : estado}</th>`;
    alfabeto.forEach(letra => {
      linha += `<td>${automato[estado][letra] || ''}</td>`;
    });
    linha += '</tr>';
    transitionTable.innerHTML += linha;
  });
}

// Adiciona palavra
function adicionarPalavra(palavra) {
  let estadoAtual = 'q0';
  if (!automato['q0']) automato['q0'] = {};

  for (let letra of palavra) {
    let proximoEstado = automato[estadoAtual][letra];
    if (!proximoEstado) {
      contadorEstados++;
      proximoEstado = 'q' + contadorEstados;
      automato[proximoEstado] = {};
      automato[estadoAtual][letra] = proximoEstado;
    }
    estadoAtual = proximoEstado;
  }
  estadoFinal.add(estadoAtual);
  atualizarTabela();

  words.push(palavra);
  renderWords();
}


// Renderiza lista de palavras SEM filtro (sempre todas)
function renderWords() {
  wordsUl.innerHTML = '';
  words.forEach((w, idx) => {
    const li = document.createElement('li');
    li.dataset.index = idx;
    li.innerHTML = `<span class="word-text">${w}</span><span class="badge">#${idx + 1}</span>`;
    li.addEventListener('click', () => highlightWordPath(w));
    wordsUl.appendChild(li);
  });
}


// Destaca caminho da palavra
function highlightWordPath(word) {
  let estadoAtual = 'q0';
  const path = [];

  for (const ch of word) {
    const proximo = automato[estadoAtual]?.[ch];
    if (!proximo) break;
    path.push({ stateFrom: estadoAtual, letter: ch, stateTo: proximo });
    estadoAtual = proximo;
  }

  // Render tabela com destaque
  inicializarTabela();
  const alfabeto = alphabet;

  Object.keys(automato).forEach(estado => {
    let linha = `<tr><th${estadoFinal.has(estado) ? ' class="state-final"' : ''}>${estadoFinal.has(estado) ? '*' + estado : estado}</th>`;
    alfabeto.forEach(letra => {
      const cell = automato[estado][letra] || '';
      const highlight = path.some(p => p.stateFrom === estado && p.letter === letra && p.stateTo === cell);
      linha += `<td${highlight ? ' class="highlight"' : ''}>${cell}</td>`;
    });
    linha += '</tr>';
    transitionTable.innerHTML += linha;
  });
}

// Pesquisa e validação com destaque dinâmico e erro
searchInput.addEventListener('input', () => {
  const val = searchInput.value.toLowerCase();
  const palavra = val.trim();

  if (val.endsWith(' ')) {
    validarPalavra(palavra);
    searchInput.value = '';
    return;
  }

  renderWords(palavra);

  if (!palavra) {
    atualizarTabela();
    resultado.innerHTML = '';
    return;
  }

  // Montar caminho do prefixo e verificar erro
  let estadoAtual = 'q0';
  const path = [];
  let erro = null;

  for (const ch of palavra) {
    const proximo = automato[estadoAtual]?.[ch];
    if (!proximo) {
      erro = { stateFrom: estadoAtual, letter: ch };
      break;
    }
    path.push({ stateFrom: estadoAtual, letter: ch, stateTo: proximo });
    estadoAtual = proximo;
  }

  // Atualizar a tabela destacando caminho e erro
  inicializarTabela();
  const alfabeto = alphabet;

  Object.keys(automato).forEach(estado => {
    let linha = `<tr><th class="${estado === 'q0' ? 'state-inicial' : ''} ${estadoFinal.has(estado) ? 'state-final' : ''}">`;
    linha += `${estado === 'q0' ? '→' : ''}${estadoFinal.has(estado) ? '*' : ''}${estado}</th>`;

    alfabeto.forEach(letra => {
      const destino = automato[estado][letra] || '';
      let classe = '';

      const isPrefix = path.some(p => p.stateFrom === estado && p.letter === letra && p.stateTo === destino);
      const isErro = erro && erro.stateFrom === estado && erro.letter === letra;

      if (isPrefix) classe = 'prefix-match';
      else if (isErro) classe = 'prefix-error';

      linha += `<td${classe ? ` class="${classe}"` : ''}>${destino}</td>`;
    });

    linha += '</tr>';
    transitionTable.innerHTML += linha;
  });

  resultado.innerHTML = erro
    ? `❌ Erro ao digitar "${palavra}" — transição inválida em "${erro.letter}"`
    : '';
});

// Validação da palavra digitada
function validarPalavra(palavra) {
  let estadoAtual = 'q0';
  for (const letra of palavra) {
    if (!automato[estadoAtual] || !automato[estadoAtual][letra]) {
      resultado.innerHTML = `❌ "${palavra}" não pertence à tabela`;
      resultado.style.color = '#ff3333';
      return;
    }
    estadoAtual = automato[estadoAtual][letra];
  }
  if (estadoFinal.has(estadoAtual)) {
    resultado.innerHTML = `✅ "${palavra}" pertence à tabela`;
    resultado.style.color = '#00ff00';
  } else {
    resultado.innerHTML = `❌ "${palavra}" não pertence à tabela`;
    resultado.style.color = '#ff3333';
  }
}

// Eventos UI
addBtn.addEventListener('click', () => {
  const palavra = wordInput.value.trim().toLowerCase();
  if (!palavra || !/^[a-z]+$/.test(palavra)) return alert('Digite apenas letras a–z.');
  adicionarPalavra(palavra);
  wordInput.value = '';
});

wordInput.addEventListener('keydown', e => { if (e.key === 'Enter') addBtn.click(); });

clearAllBtn.addEventListener('click', () => {
  if (!confirm('Limpar autômato e palavras?')) return;
  Object.keys(automato).forEach(k => delete automato[k]);
  estadoFinal.clear();
  contadorEstados = 0;
  words.length = 0;
  inicializarTabela();
  renderWords();
  resultado.innerHTML = '';
});

// Inicialização
inicializarTabela();
