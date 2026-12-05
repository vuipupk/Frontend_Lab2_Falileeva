import confetti from 'canvas-confetti';
import { EMOJIS, MAX_MOVES, shuffle, isMatch, checkWin, checkLose } from './logic.js';
import './style.css';

const elements = {
  board: document.getElementById('board'),
  movesCount: document.getElementById('moves-count'),
  timer: document.getElementById('timer'),
  chatInput: document.getElementById('chat-input'),
  chatList: document.getElementById('chat-list'),
  matchList: document.getElementById('match-list'),
  modal: document.getElementById('message-modal'),
  modalTitle: document.getElementById('modal-title'),
  modalText: document.getElementById('modal-text'),
  restartBtn: document.getElementById('restart-btn'),
  modalRestartBtn: document.getElementById('modal-restart-btn'),
};

let state = {
  cards: [],
  flipped: [],
  matched: [],
  moves: 0,
  status: 'playing',
  locked: false,
  chat: [],
  matchHistory: [],
  elapsedTime: 0,
};

let lastFrameTime = 0;
let animationId = null;
let flipTimeoutId = null;

function saveGame() {
  const dataToSave = {
    cards: state.cards,
    flipped: state.flipped,
    matched: state.matched,
    moves: state.moves,
    status: state.status,
    matchHistory: state.matchHistory,
    chat: state.chat,
    elapsedTime: state.elapsedTime,
  };
  localStorage.setItem('memoryGameState', JSON.stringify(dataToSave));
}

function loadGame() {
  const savedData = localStorage.getItem('memoryGameState');
  if (!savedData) return false;

  try {
    const parsed = JSON.parse(savedData);

    if (
      Array.isArray(parsed.cards) &&
      Array.isArray(parsed.matched) &&
      Array.isArray(parsed.chat) &&
      Array.isArray(parsed.matchHistory)
    ) {
      let savedFlipped = Array.isArray(parsed.flipped) ? parsed.flipped : [];
      if (savedFlipped.length >= 2) savedFlipped = [];

      state = {
        ...state,
        cards: parsed.cards,
        flipped: savedFlipped,
        matched: parsed.matched,
        moves: parsed.moves || 0,
        status: parsed.status || 'playing',
        matchHistory: parsed.matchHistory,
        chat: parsed.chat,
        elapsedTime: parsed.elapsedTime || 0,
        locked: false,
      };

      if (state.moves >= MAX_MOVES && state.status !== 'won' && state.matched.length < 16) {
        state.status = 'lost';
      }

      return true;
    }
  } catch {
    localStorage.removeItem('memoryGameState');
  }
  return false;
}

function initGame() {
  if (flipTimeoutId) clearTimeout(flipTimeoutId);
  const doubleEmojis = [...EMOJIS, ...EMOJIS];
  state = {
    cards: shuffle(doubleEmojis),
    flipped: [],
    matched: [],
    moves: 0,
    status: 'playing',
    locked: false,
    chat: [],
    matchHistory: [],
    elapsedTime: 0,
  };
  lastFrameTime = performance.now();
  elements.modal.classList.add('hidden');
  localStorage.removeItem('memoryGameState');
  saveGame();
  render();
  if (!animationId) gameLoop(performance.now());
}

function updateTimerDisplay() {
  const seconds = Math.floor(state.elapsedTime / 1000);
  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');
  elements.timer.textContent = `${mins}:${secs}`;
}

function gameLoop(timestamp) {
  if (state.status === 'playing' && !state.locked) {
    const deltaTime = timestamp - lastFrameTime;
    if (deltaTime > 0 && deltaTime < 1000) {
      state.elapsedTime += deltaTime;
      updateTimerDisplay();
    }
  }
  lastFrameTime = timestamp;
  animationId = requestAnimationFrame(gameLoop);
}

function render() {
  elements.movesCount.textContent = state.moves;

  updateTimerDisplay();

  elements.board.innerHTML = '';

  state.cards.forEach((emoji, index) => {
    const card = document.createElement('div');
    card.className = 'card';
    if (state.flipped.includes(index) || state.matched.includes(index))
      card.classList.add('flipped');
    if (state.matched.includes(index)) card.classList.add('matched');
    card.dataset.index = index;

    const front = document.createElement('div');
    front.className = 'card-front';
    front.textContent = '?';

    const back = document.createElement('div');
    back.className = 'card-back';
    back.textContent = emoji;

    card.appendChild(front);
    card.appendChild(back);
    elements.board.appendChild(card);
  });

  elements.chatList.innerHTML = '';
  state.chat.forEach((msg, index) => {
    const li = document.createElement('li');
    li.textContent = msg;
    li.dataset.index = index;
    li.title = 'Нажмите, чтобы удалить';
    elements.chatList.appendChild(li);
  });

  elements.matchList.innerHTML = '';
  state.matchHistory.forEach((pair) => {
    const li = document.createElement('li');
    li.textContent = pair;
    li.style.cursor = 'default';
    elements.matchList.appendChild(li);
  });
}

function handleCardClick(event) {
  if (state.locked || state.status !== 'playing') return;
  if (state.flipped.length >= 2) return;
  const card = event.target.closest('.card');
  if (!card) return;

  const index = parseInt(card.dataset.index, 10);
  if (state.flipped.includes(index) || state.matched.includes(index)) return;

  state.flipped.push(index);

  if (state.flipped.length === 2) {
    state.moves++;
    const [first, second] = state.flipped;

    if (isMatch(state.cards[first], state.cards[second])) {
      state.matched.push(first, second);
      state.flipped = [];
      state.matchHistory.push(`${state.cards[first]} ${state.cards[second]}`);

      if (checkWin(state.matched)) {
        state.status = 'won';
        confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
        showModal('Вы победили! 🎉', 'Вы нашли все пары!');
      } else if (checkLose(state.moves, state.matched)) {
        state.status = 'lost';
        showModal('Вы проиграли 😢', 'Закончились ходы.');
      }
    } else {
      state.locked = true;
      flipTimeoutId = setTimeout(() => {
        state.flipped = [];
        state.locked = false;
        if (checkLose(state.moves, state.matched)) {
          state.status = 'lost';
          showModal('Вы проиграли 😢', 'Закончились ходы.');
        }
        saveGame();
        render();
      }, 1000);
    }
  }

  saveGame();
  render();
}

function handleChatInput(event) {
  if (event.key === 'Enter' && event.target.value.trim() !== '') {
    state.chat.push(event.target.value.trim());
    event.target.value = '';
    saveGame();
    render();
  }
}

function handleChatRemove(event) {
  const li = event.target.closest('li');
  if (li && li.dataset.index !== undefined) {
    const index = parseInt(li.dataset.index, 10);
    state.chat.splice(index, 1);
    saveGame();
    render();
  }
}

function showModal(title, text) {
  elements.modalTitle.textContent = title;
  elements.modalText.textContent = text;
  elements.modal.classList.remove('hidden');
}

elements.board.addEventListener('click', handleCardClick);
elements.chatInput.addEventListener('keydown', handleChatInput);
elements.chatList.addEventListener('click', handleChatRemove);
elements.restartBtn.addEventListener('click', initGame);
elements.modalRestartBtn.addEventListener('click', initGame);

if (!loadGame()) {
  initGame();
} else {
  render();
  if (state.status === 'won') showModal('Вы победили! 🎉', 'Вы нашли все пары!');
  if (state.status === 'lost') showModal('Вы проиграли 😢', 'Закончились ходы.');
  animationId = requestAnimationFrame(gameLoop);
}