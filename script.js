const board = document.getElementById('board');
const movesCount = document.getElementById('moves-count');
const modal = document.getElementById('message-modal');
const modalTitle = document.getElementById('modal-title');
const modalText = document.getElementById('modal-text');
const restartBtn = document.getElementById('restart-btn');
const modalRestartBtn = document.getElementById('modal-restart-btn');

const EMOJIS = ['🍎', '🍌', '🍇', '🍒', '🍉', '🍋', '🥝', '🍓'];
const MAX_MOVES = 15;

const state = {
    cards: [],
    flipped: [],
    matched: [],
    moves: 0,
    status: 'playing',
    locked: false
};

function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        let j = Math.floor(Math.random() * (i + 1));
        let temp = array[i];
        array[i] = array[j];
        array[j] = temp;
    }
    return array;
}

function initGame() {
    state.matched = [];
    state.flipped = [];
    state.moves = 0;
    state.status = 'playing';
    state.locked = false;

    let doubleEmojis = EMOJIS.concat(EMOJIS);
    state.cards = shuffle(doubleEmojis);

    modal.classList.add('hidden');
    localStorage.removeItem('memoryGameState');
    render();
}

function loadGame() {
    let savedData = localStorage.getItem('memoryGameState');
    
    if (savedData) {
        let parsedData = JSON.parse(savedData);
        
        state.cards = parsedData.cards;
        state.matched = parsedData.matched;
        state.moves = parsedData.moves;
        state.status = parsedData.status;
        state.flipped = [];
        state.locked = false;

        render();

        if (state.status === 'won') showModal('Вы победили! 🎉', 'Вы нашли все пары!', '#28a745');
        if (state.status === 'lost') showModal('Вы проиграли 😢', 'Закончились ходы.', '#e74c3c');
    } else {
        initGame();
    }
}

function saveGame() {
    localStorage.setItem('memoryGameState', JSON.stringify(state));
}

function render() {
    board.innerHTML = '';
    movesCount.textContent = state.moves;

    state.cards.forEach(function(emoji, index) {
        let card = document.createElement('div');
        card.classList.add('card');
        card.setAttribute('data-index', index);
        card.setAttribute('tabindex', '0');

        let front = document.createElement('div');
        front.classList.add('card-front');
        front.textContent = '?';

        let back = document.createElement('div');
        back.classList.add('card-back');
        back.textContent = emoji;

        card.appendChild(front);
        card.appendChild(back);

        if (state.flipped.includes(index) || state.matched.includes(index)) {
            card.classList.add('flipped');
        }
        if (state.matched.includes(index)) {
            card.classList.add('matched');
        }

        card.addEventListener('click', handleCardClick);
        card.addEventListener('keydown', handleKeyDown);

        board.appendChild(card);
    });
}

function handleCardClick(event) {
    if (state.locked || state.status !== 'playing') return;

    let card = event.currentTarget;
    let index = parseInt(card.getAttribute('data-index'));

    if (state.flipped.includes(index) || state.matched.includes(index)) return;

    state.flipped.push(index);
    render();
    saveGame();

    if (state.flipped.length === 2) {
        state.moves++;
        render();
        checkMatch();
    }
}

function handleKeyDown(event) {
    if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        handleCardClick(event);
    }
}

function checkMatch() {
    let firstIndex = state.flipped[0];
    let secondIndex = state.flipped[1];

    if (state.cards[firstIndex] === state.cards[secondIndex]) {
        state.matched.push(firstIndex);
        state.matched.push(secondIndex);
        state.flipped = [];

        render();
        saveGame();
        checkWin();
    } else {
        state.locked = true;

        setTimeout(function() {
            state.flipped = [];
            state.locked = false;
            render();
            checkLose();
        }, 1000);
    }
}

function checkWin() {
    if (state.matched.length === 16) {
        state.status = 'won';
        showModal('Вы победили! 🎉', 'Вы нашли все пары!', '#28a745');
        saveGame();
    }
}

function checkLose() {
    if (state.moves >= MAX_MOVES && state.matched.length < 16) {
        state.status = 'lost';
        showModal('Вы проиграли 😢', 'Закончились ходы.', '#e74c3c');
        saveGame();
    }
}

function showModal(title, text, color) {
    modalTitle.textContent = title;
    modalTitle.style.color = color;
    modalText.textContent = text;
    modal.classList.remove('hidden');
}

restartBtn.addEventListener('click', initGame);
modalRestartBtn.addEventListener('click', initGame);

loadGame();