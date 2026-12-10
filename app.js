const CATEGORIES = [
  { id: 'ones', label: 'Unos' },
  { id: 'twos', label: 'Doses' },
  { id: 'threes', label: 'Treses' },
  { id: 'fours', label: 'Cuatros' },
  { id: 'fives', label: 'Cincos' },
  { id: 'sixes', label: 'Seises' },
  { id: 'straight', label: 'Escalera' },
  { id: 'full', label: 'Full' },
  { id: 'poker', label: 'Póker' },
  { id: 'generala', label: 'Generala' }
];
const STORAGE_KEY = 'la-generala-game-v1';
const playersGrid = document.querySelector('#players-grid');
const playerTabs = document.querySelector('#player-tabs');
const playerForm = document.querySelector('#add-player-form');
const playerNameInput = document.querySelector('#player-name');
const roundCount = document.querySelector('#round-count');
const toast = document.querySelector('#toast');
let players = loadGame();
let activePlayerId = players[0]?.id ?? null;
let toastTimeout;

function loadGame() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (Array.isArray(saved) && saved.every(isValidPlayer)) return saved;
  } catch (error) {
    console.error('No se pudo recuperar la partida guardada.', error);
  }
  return [
    { id: crypto.randomUUID(), name: 'Jugador 1', scores: {} },
    { id: crypto.randomUUID(), name: 'Jugador 2', scores: {} }
  ];
}

function isValidPlayer(player) {
  return player && typeof player.id === 'string' &&
    typeof player.name === 'string' && player.scores &&
    typeof player.scores === 'object' && !Array.isArray(player.scores);
}

function saveGame() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(players));
  } catch (error) {
    console.error('No se pudo guardar la partida.', error);
    showToast('No se pudo guardar la partida en este dispositivo.');
  }
}

function render() {
  playersGrid.replaceChildren();
  playerTabs.replaceChildren();
  if (players.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'Sumá al menos un jugador para empezar la partida.';
    playersGrid.append(empty);
  } else {
    if (!players.some(player => player.id === activePlayerId)) activePlayerId = players[0].id;
    players.forEach((player, index) => {
      const tab = document.createElement('button');
      tab.className = 'player-tab';
      tab.type = 'button';
      tab.id = `player-tab-${player.id}`;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', 'player-scorecard');
      tab.setAttribute('aria-selected', String(player.id === activePlayerId));
      tab.tabIndex = player.id === activePlayerId ? 0 : -1;
      const number = document.createElement('span');
      number.className = 'player-tab-number';
      number.textContent = String(index + 1);
      const name = document.createElement('span');
      name.className = 'player-tab-name';
      name.textContent = player.name;
      tab.append(number, name);
      tab.addEventListener('click', () => {
        activePlayerId = player.id;
        render();
      });
      tab.addEventListener('keydown', event => {
        let nextIndex;
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % players.length;
        else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + players.length) % players.length;
        else if (event.key === 'Home') nextIndex = 0;
        else if (event.key === 'End') nextIndex = players.length - 1;
        else return;
        event.preventDefault();
        activePlayerId = players[nextIndex].id;
        render();
        document.querySelector(`#player-tab-${activePlayerId}`).focus();
      });
      playerTabs.append(tab);
    });
    const activePlayer = players.find(player => player.id === activePlayerId);
    playersGrid.setAttribute('role', 'tabpanel');
    playersGrid.setAttribute('aria-labelledby', `player-tab-${activePlayer.id}`);
    playersGrid.append(createPlayerCard(activePlayer, players.indexOf(activePlayer)));
  }
  const completedRounds = players.length
    ? Math.max(...players.map(player => CATEGORIES.filter(category => hasScore(player, category.id)).length))
    : 0;
  roundCount.textContent = `${completedRounds} / ${CATEGORIES.length} rondas`;
}

function hasScore(player, categoryId) {
  return Object.prototype.hasOwnProperty.call(player.scores, categoryId) &&
    player.scores[categoryId] !== '';
}

function createPlayerCard(player, index) {
  const card = document.createElement('article');
  card.className = 'player-card';
  card.id = 'player-scorecard';

  const head = document.createElement('header');
  head.className = 'player-head';
  const nameWrap = document.createElement('div');
  nameWrap.className = 'player-name-wrap';
  const label = document.createElement('span');
  label.className = 'player-label';
  label.textContent = `JUGADOR ${index + 1}`;
  const name = document.createElement('div');
  name.className = 'player-name';
  name.textContent = player.name;
  nameWrap.append(label, name);

  const remove = document.createElement('button');
  remove.className = 'remove-player';
  remove.type = 'button';
  remove.setAttribute('aria-label', `Quitar a ${player.name}`);
  remove.textContent = '×';
  remove.addEventListener('click', () => removePlayer(player.id));
  head.append(nameWrap, remove);

  const list = document.createElement('div');
  list.className = 'score-list';
  for (const category of CATEGORIES) {
    const row = document.createElement('label');
    row.className = 'score-row';
    const categoryName = document.createElement('span');
    categoryName.className = 'category';
    categoryName.textContent = category.label;
    const input = document.createElement('input');
    input.className = 'score-input';
    input.type = 'number';
    input.min = '0';
    input.max = '100';
    input.step = '1';
    input.inputMode = 'numeric';
    input.placeholder = '—';
    input.value = hasScore(player, category.id) ? player.scores[category.id] : '';
    input.setAttribute('aria-label', `${category.label}, ${player.name}`);
    input.addEventListener('change', () => updateScore(player.id, category.id, input));
    row.append(categoryName, input);
    list.append(row);
  }

  const totalRow = document.createElement('footer');
  totalRow.className = 'total-row';
  const totalLabel = document.createElement('span');
  totalLabel.className = 'total-label';
  totalLabel.textContent = 'TOTAL';
  const totalValue = document.createElement('strong');
  totalValue.className = 'total-value';
  totalValue.textContent = getTotal(player).toLocaleString('es-AR');
  totalRow.append(totalLabel, totalValue);
  card.append(head, list, totalRow);
  return card;
}

function getTotal(player) {
  return Object.values(player.scores).reduce((total, score) => {
    const value = Number(score);
    return Number.isFinite(value) && value >= 0 ? total + value : total;
  }, 0);
}

function updateScore(playerId, categoryId, input) {
  const player = players.find(item => item.id === playerId);
  if (!player) return;
  if (input.value === '') {
    delete player.scores[categoryId];
  } else {
    const score = Number(input.value);
    if (!Number.isInteger(score) || score < 0 || score > 100) {
      input.setCustomValidity('Ingresá un puntaje entero entre 0 y 100.');
      input.reportValidity();
      input.setCustomValidity('');
      input.value = hasScore(player, categoryId) ? player.scores[categoryId] : '';
      return;
    }
    player.scores[categoryId] = score;
  }
  saveGame();
  render();
}

function addPlayer(name) {
  const player = { id: crypto.randomUUID(), name, scores: {} };
  players.push(player);
  activePlayerId = player.id;
  saveGame();
  render();
  document.querySelector(`#player-tab-${player.id}`).scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

function removePlayer(playerId) {
  const player = players.find(item => item.id === playerId);
  if (!player) return;
  if (!window.confirm(`¿Quitar a ${player.name} de la partida?`)) return;
  players = players.filter(item => item.id !== playerId);
  if (activePlayerId === playerId) activePlayerId = players[0]?.id ?? null;
  saveGame();
  render();
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => toast.classList.remove('visible'), 2800);
}

playerForm.addEventListener('submit', event => {
  event.preventDefault();
  const name = playerNameInput.value.trim();
  if (!name) {
    playerNameInput.focus();
    return;
  }
  addPlayer(name);
  playerNameInput.value = '';
  playerNameInput.focus();
});

document.querySelector('#new-game').addEventListener('click', () => {
  if (!window.confirm('¿Empezar una partida nueva? Se borrarán los puntajes actuales.')) return;
  players = players.map(player => ({ ...player, scores: {} }));
  saveGame();
  render();
  showToast('¡Arrancó una nueva partida!');
});

render();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(error => {
      console.error('No se pudo activar el modo sin conexión.', error);
    });
  });
}
