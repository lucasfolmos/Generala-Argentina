const CATEGORIES = [
  { id: 'ones', label: 'Unos', faceValue: 1 },
  { id: 'twos', label: 'Doses', faceValue: 2 },
  { id: 'threes', label: 'Treses', faceValue: 3 },
  { id: 'fours', label: 'Cuatros', faceValue: 4 },
  { id: 'fives', label: 'Cincos', faceValue: 5 },
  { id: 'sixes', label: 'Seises', faceValue: 6 },
  { id: 'straight', label: 'Escalera', allowedScores: [0, 20, 25] },
  { id: 'full', label: 'Full', allowedScores: [0, 30, 35] },
  { id: 'poker', label: 'Póker', allowedScores: [0, 40, 45] },
  { id: 'generala', label: 'Generala', allowedScores: [0, 50, 55] },
  { id: 'doubleGenerala', label: 'Doble Generala', allowedScores: [0, 50, 55] }
];
const STORAGE_KEY = 'la-generala-game-v1';
const playersGrid = document.querySelector('#players-grid');
const playerTabs = document.querySelector('#player-tabs');
const playerForm = document.querySelector('#add-player-form');
const playerNameInput = document.querySelector('#player-name');
const roundCount = document.querySelector('#round-count');
const toast = document.querySelector('#toast');
const resultsDialog = document.querySelector('#results-dialog');
const podiumList = document.querySelector('#podium-list');
const winnerSummary = document.querySelector('#winner-summary');
const whatsappButton = document.querySelector('#share-whatsapp');
const storyButton = document.querySelector('#share-story');
let discardedScores = false;
let players = loadGame();
let activePlayerId = players[0]?.id ?? null;
let toastTimeout;
let completedGameShown = false;
let resultShareImage = null;

function loadGame() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (Array.isArray(saved) && saved.every(isValidPlayer)) {
      return saved.map(player => {
        const scores = {};
        for (const [categoryId, score] of Object.entries(player.scores)) {
          const category = CATEGORIES.find(item => item.id === categoryId);
          if (category && isValidScore(category, Number(score))) scores[categoryId] = Number(score);
          else discardedScores = true;
        }
        return { ...player, scores };
      });
    }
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
    playersGrid.removeAttribute('role');
    playersGrid.removeAttribute('aria-labelledby');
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
    const completedRounds = CATEGORIES.filter(category => hasScore(activePlayer, category.id)).length;
    roundCount.textContent = `${completedRounds} / ${CATEGORIES.length} jugadas`;
  }
  if (players.length === 0) roundCount.textContent = `0 / ${CATEGORIES.length} jugadas`;
  maybeShowResults();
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
    const select = document.createElement('select');
    select.className = 'score-input';
    select.setAttribute('aria-label', `${category.label}, ${player.name}`);
    const emptyOption = document.createElement('option');
    emptyOption.value = '';
    emptyOption.textContent = '—';
    select.append(emptyOption);
    for (const score of getAllowedScores(category)) {
      const option = document.createElement('option');
      option.value = String(score);
      const isServedScore = category.allowedScores &&
        score === Math.max(...category.allowedScores);
      option.textContent = isServedScore ? `${score}*` : String(score);
      select.append(option);
    }
    select.value = hasScore(player, category.id) ? String(player.scores[category.id]) : '';
    select.addEventListener('change', () => updateScore(player.id, category.id, select));
    row.append(categoryName, select);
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

function getAllowedScores(category) {
  if (category.allowedScores) return category.allowedScores;
  return Array.from({ length: 6 }, (_, diceCount) => diceCount * category.faceValue);
}

function isValidScore(category, score) {
  return Number.isInteger(score) && getAllowedScores(category).includes(score);
}

function isGameComplete() {
  return players.length > 0 &&
    players.every(player => CATEGORIES.every(category => hasScore(player, category.id)));
}

function updateScore(playerId, categoryId, select) {
  const player = players.find(item => item.id === playerId);
  if (!player) return;
  if (select.value === '') {
    delete player.scores[categoryId];
  } else {
    const score = Number(select.value);
    const category = CATEGORIES.find(item => item.id === categoryId);
    if (!category || !isValidScore(category, score)) {
      showToast('Ese puntaje no está permitido para esta jugada.');
      select.value = hasScore(player, categoryId) ? String(player.scores[categoryId]) : '';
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

function getRankedPlayers() {
  return [...players].sort((first, second) => getTotal(second) - getTotal(first));
}

function getShareMessage(rankedPlayers) {
  const places = ['🥇', '🥈', '🥉'];
  const podium = rankedPlayers.slice(0, 3)
    .map((player, index) => `${places[index]} ${player.name}: ${getTotal(player)} puntos`)
    .join('\n');
  return `🏆 Generala Argentina\n${podium}`;
}

function renderResults() {
  const rankedPlayers = getRankedPlayers();
  const topScore = getTotal(rankedPlayers[0]);
  const winners = rankedPlayers.filter(player => getTotal(player) === topScore);
  const winnerNames = winners.map(player => player.name);
  const winnerText = winnerNames.length > 1
    ? `${winnerNames.slice(0, -1).join(', ')} y ${winnerNames.at(-1)}`
    : winnerNames[0];
  winnerSummary.textContent = winners.length > 1
    ? `${winnerText} comparten el primer puesto con ${topScore} puntos.`
    : `${winnerText} gana con ${topScore} puntos.`;

  podiumList.replaceChildren();
  const medals = ['🥇', '🥈', '🥉'];
  rankedPlayers.slice(0, 3).forEach((player, index) => {
    const item = document.createElement('li');
    item.className = `podium-item podium-place-${index + 1}`;
    const medal = document.createElement('span');
    medal.className = 'podium-medal';
    medal.setAttribute('aria-hidden', 'true');
    medal.textContent = medals[index];
    const name = document.createElement('span');
    name.className = 'podium-name';
    name.textContent = player.name;
    const score = document.createElement('strong');
    score.className = 'podium-score';
    score.textContent = `${getTotal(player)} pts`;
    item.append(medal, name, score);
    podiumList.append(item);
  });

  resultShareImage = null;
  whatsappButton.disabled = true;
  storyButton.disabled = true;
  drawSharePoster(rankedPlayers).then(image => {
    resultShareImage = image;
    whatsappButton.disabled = false;
    storyButton.disabled = false;
  }).catch(error => {
    console.error('No se pudo preparar la imagen del podio.', error);
    whatsappButton.disabled = false;
    storyButton.disabled = false;
  });
}

function maybeShowResults() {
  if (!isGameComplete()) {
    completedGameShown = false;
    return;
  }
  if (completedGameShown) return;
  completedGameShown = true;
  renderResults();
  resultsDialog.showModal();
}

function roundedRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

function drawPosterDie(context, centerX, centerY, size, rotation, pips) {
  context.save();
  context.translate(centerX, centerY);
  context.rotate(rotation);
  context.shadowColor = 'rgba(24, 60, 91, .3)';
  context.shadowBlur = 12;
  context.shadowOffsetY = 8;
  roundedRect(context, -size / 2, -size / 2, size, size, size * .18);
  context.fillStyle = '#183c5b';
  context.fill();
  context.shadowColor = 'transparent';
  context.shadowBlur = 0;
  context.shadowOffsetY = 0;
  roundedRect(context, -size / 2 + 6, -size / 2 + 6, size - 12, size - 12, size * .15);
  const face = context.createLinearGradient(-size / 2, -size / 2, size / 2, size / 2);
  face.addColorStop(0, '#ffffff');
  face.addColorStop(1, '#eaf7fc');
  context.fillStyle = face;
  context.fill();
  context.fillStyle = '#183c5b';
  for (const [x, y] of pips) {
    context.beginPath();
    context.arc((x - .5) * size, (y - .5) * size, size * .07, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

function drawSharePoster(rankedPlayers) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No se pudo preparar la imagen del podio.');

  const background = context.createLinearGradient(0, 0, 1080, 1920);
  background.addColorStop(0, '#dff3fb');
  background.addColorStop(1, '#f8fcff');
  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);

  roundedRect(context, 48, 48, 984, 1824, 58);
  context.fillStyle = '#ffffff';
  context.fill();
  context.strokeStyle = '#b7e0f0';
  context.lineWidth = 5;
  context.stroke();

  const flagWidth = 390;
  const flagX = (canvas.width - flagWidth) / 2;
  context.fillStyle = '#79c9ec';
  context.fillRect(flagX, 155, flagWidth, 44);
  context.fillStyle = '#ffffff';
  context.fillRect(flagX, 199, flagWidth, 44);
  context.fillStyle = '#79c9ec';
  context.fillRect(flagX, 243, flagWidth, 44);
  context.fillStyle = '#f4c34f';
  context.beginPath();
  context.arc(canvas.width / 2, 221, 19, 0, Math.PI * 2);
  context.fill();

  context.textAlign = 'center';
  context.fillStyle = '#268dbb';
  context.font = '700 32px system-ui, sans-serif';
  context.fillText('GENERALA ARGENTINA', 540, 365);
  context.fillStyle = '#183c5b';
  context.font = '700 72px Georgia, serif';
  context.fillText('¡Tenemos podio!', 540, 465);

  context.fillStyle = '#fff5ce';
  context.beginPath();
  context.arc(540, 675, 145, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = '#f4c34f';
  context.lineWidth = 5;
  context.stroke();

  drawPosterDie(context, 390, 675, 128, -Math.PI / 18, [
    [.27, .27], [.73, .27], [.5, .5], [.27, .73], [.73, .73]
  ]);
  drawPosterDie(context, 690, 675, 128, Math.PI / 18, [
    [.27, .27], [.73, .27], [.27, .5], [.73, .5], [.27, .73], [.73, .73]
  ]);

  context.fillStyle = '#d59b24';
  context.beginPath();
  context.moveTo(470, 600);
  context.lineTo(610, 600);
  context.lineTo(595, 700);
  context.quadraticCurveTo(540, 770, 485, 700);
  context.closePath();
  context.fill();
  context.strokeStyle = '#d59b24';
  context.lineWidth = 18;
  context.beginPath();
  context.arc(463, 637, 44, -Math.PI / 2, Math.PI / 2);
  context.stroke();
  context.beginPath();
  context.arc(617, 637, 44, Math.PI / 2, -Math.PI / 2);
  context.stroke();
  context.fillRect(525, 749, 30, 60);
  roundedRect(context, 485, 805, 110, 22, 8);
  context.fill();
  context.fillStyle = '#fff8db';
  context.font = '700 68px Georgia, serif';
  context.fillText('★', 540, 690);

  const topScore = getTotal(rankedPlayers[0]);
  const winners = rankedPlayers.filter(player => getTotal(player) === topScore);
  const winnerText = winners.length > 1
    ? `${winners.slice(0, -1).map(player => player.name).join(', ')} y ${winners.at(-1).name}`
    : winners[0].name;
  context.fillStyle = '#6d8495';
  context.font = '700 28px system-ui, sans-serif';
  context.fillText(winners.length > 1 ? 'EMPATE EN EL PRIMER PUESTO' : 'CAMPEÓN / CAMPEONA', 540, 910);
  context.fillStyle = '#183c5b';
  context.font = '700 54px Georgia, serif';
  context.fillText(winnerText, 540, 985, 820);
  context.fillStyle = '#268dbb';
  context.font = '700 42px system-ui, sans-serif';
  context.fillText(`${topScore} puntos`, 540, 1050);

  const medals = ['🥇', '🥈', '🥉'];
  rankedPlayers.slice(0, 3).forEach((player, index) => {
    const y = 1140 + index * 160;
    roundedRect(context, 125, y, 830, 120, 26);
    context.fillStyle = index === 0 ? '#fff7dc' : '#f1f8fb';
    context.fill();
    context.fillStyle = '#183c5b';
    context.textAlign = 'left';
    context.font = '700 42px system-ui, sans-serif';
    context.fillText(medals[index], 165, y + 77);
    context.font = '700 36px Georgia, serif';
    context.fillText(player.name, 250, y + 75, 430);
    context.textAlign = 'right';
    context.fillStyle = '#268dbb';
    context.font = '700 32px system-ui, sans-serif';
    context.fillText(`${getTotal(player)} pts`, 900, y + 75);
  });

  context.textAlign = 'center';
  context.fillStyle = '#6d8495';
  context.font = '600 27px system-ui, sans-serif';
  context.fillText('Dados, sobremesa y amigos.', 540, 1640);
  context.fillStyle = '#bd5747';
  context.font = '700 24px system-ui, sans-serif';
  context.fillText('¡Gracias por jugar!', 540, 1684);
  context.fillStyle = '#183c5b';
  context.font = '600 25px system-ui, sans-serif';
  context.fillText('desarrollado por lucasfolmos', 540, 1730);
  context.fillStyle = '#268dbb';
  context.font = '700 25px monospace';
  context.fillText('powered by >_Tech-House<', 540, 1774);

  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      if (!blob) {
        reject(new Error('No se pudo generar la imagen del podio.'));
        return;
      }
      resolve(new File([blob], 'podio-generala-argentina.png', { type: 'image/png' }));
    }, 'image/png');
  });
}

function downloadShareImage(image) {
  const imageUrl = URL.createObjectURL(image);
  const downloadLink = document.createElement('a');
  downloadLink.href = imageUrl;
  downloadLink.download = image.name;
  downloadLink.click();
  window.setTimeout(() => URL.revokeObjectURL(imageUrl), 1000);
  showToast('Imagen descargada. Ya podés subirla a tu historia.');
}

function shareImageFromDevice() {
  if (!resultShareImage || !navigator.share || !navigator.canShare?.({ files: [resultShareImage] })) {
    return false;
  }
  navigator.share({
    files: [resultShareImage],
    title: 'Podio de Generala Argentina',
    text: getShareMessage(getRankedPlayers())
  }).catch(error => {
    if (error.name !== 'AbortError') {
      console.error('No se pudo compartir el podio.', error);
      showToast('No se pudo compartir la imagen.');
    }
  });
  return true;
}

document.querySelector('#close-results').addEventListener('click', () => resultsDialog.close());

resultsDialog.addEventListener('click', event => {
  if (event.target === resultsDialog) resultsDialog.close();
});

whatsappButton.addEventListener('click', () => {
  if (shareImageFromDevice()) return;
  const message = getShareMessage(getRankedPlayers());
  window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
});

storyButton.addEventListener('click', () => {
  if (shareImageFromDevice()) return;
  if (resultShareImage) downloadShareImage(resultShareImage);
  else showToast('Todavía no se pudo preparar la imagen. Cerrá y abrí el podio para reintentar.');
});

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
  completedGameShown = false;
  if (resultsDialog.open) resultsDialog.close();
  saveGame();
  render();
  showToast('¡Arrancó una nueva partida!');
});

render();
if (discardedScores) {
  saveGame();
  showToast('Quité puntajes anteriores que no cumplían las reglas actuales.');
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(error => {
      console.error('No se pudo activar el modo sin conexión.', error);
    });
  });
}
