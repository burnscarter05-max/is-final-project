const roundNumber = document.querySelector("#round-number");
const clue = document.querySelector("#clue");
const hint = document.querySelector("#hint");
const form = document.querySelector("#guess-form");
const guess = document.querySelector("#guess");
const feedback = document.querySelector("#feedback");
const reward = document.querySelector("#reward");
const next = document.querySelector("#next");

let round = 0;
let misses = 0;
const roundsPerGame = 5;
const deckKey = "kanye-quiz-deck-v1";
let deck = loadDeck();
let song;

function normalizeTitle(title) {
    return title.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function spellingDistance(answer, title) {
    const distance = Array.from({ length: answer.length + 1 }, (_, row) => [row]);
    distance[0] = Array.from({ length: title.length + 1 }, (_, column) => column);

    for (let row = 1; row <= answer.length; row += 1) {
        for (let column = 1; column <= title.length; column += 1) {
            const sameLetter = answer[row - 1] === title[column - 1];
            distance[row][column] = Math.min(
                distance[row - 1][column] + 1,
                distance[row][column - 1] + 1,
                distance[row - 1][column - 1] + (sameLetter ? 0 : 1)
            );
            if (row > 1 && column > 1 &&
                answer[row - 1] === title[column - 2] &&
                answer[row - 2] === title[column - 1]) {
                distance[row][column] = Math.min(distance[row][column], distance[row - 2][column - 2] + 1);
            }
        }
    }

    return distance[answer.length][title.length];
}

function matchesTitle(answer, title) {
    const expected = normalizeTitle(title);
    if (answer === expected) return true;
    const tolerance = expected.length >= 10 ? 2 : expected.length >= 5 ? 1 : 0;
    if (Math.abs(answer.length - expected.length) > tolerance) return false;

    const distance = spellingDistance(answer, expected);
    return distance <= tolerance && !songs.some((track) =>
        track.title !== title && normalizeTitle(track.title) === answer
    );
}

function finishRound() {
    form.hidden = true;
    hint.hidden = true;
    next.textContent = round === roundsPerGame - 1 ? "Play again" : "Next song";
    next.hidden = false;
    next.focus();
}

function showHint() {
    const album = song.album === "Standalone singles" ? "Standalone single" : song.album;
    const title = song.title.replace(/[a-z0-9]+/gi, (word) => {
        const visible = Math.min(misses + 1, Math.max(1, word.length - 1));
        return word.slice(0, visible) + "_".repeat(word.length - visible);
    });
    hint.textContent = `${album} · Title: ${title}`;
}

function showRound() {
    misses = 0;
    song = drawSong();
    roundNumber.textContent = `Round ${round + 1} of ${roundsPerGame}`;
    clue.textContent = song.lyric ? `“${song.lyric}”` : song.clue;
    showHint();
    hint.hidden = false;
    form.reset();
    form.hidden = false;
    feedback.textContent = "";
    feedback.classList.remove("correct");
    reward.hidden = true;
    next.hidden = true;
}

function loadDeck() {
    try {
        const saved = JSON.parse(localStorage.getItem(deckKey));
        if (Array.isArray(saved) && new Set(saved).size === saved.length &&
            saved.every((index) => Number.isInteger(index) && songs[index])) {
            return saved;
        }
    } catch {
        // Local file and private browsing settings may restrict storage.
    }
    return [];
}

function drawSong() {
    if (deck.length === 0) {
        deck = songs.map((_, index) => index);
        for (let index = deck.length - 1; index > 0; index -= 1) {
            const swapIndex = Math.floor(Math.random() * (index + 1));
            [deck[index], deck[swapIndex]] = [deck[swapIndex], deck[index]];
        }
    }
    const index = deck.pop();
    try {
        localStorage.setItem(deckKey, JSON.stringify(deck));
    } catch {
        // Keep using the shuffled deck in memory when storage is unavailable.
    }
    return songs[index];
}

form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (form.hidden) return;

    const answer = normalizeTitle(guess.value);
    if (!answer) {
        feedback.textContent = "Enter a song title to make a guess.";
        guess.focus();
        return;
    }

    if (!matchesTitle(answer, song.title)) {
        misses += 1;
        if (misses === 3) {
            feedback.textContent = `The answer was ${song.title}.`;
            finishRound();
            return;
        }

        showHint();
        const guessesLeft = misses === 1 ? "2 guesses left." : "1 guess left.";
        feedback.textContent = `${guessesLeft} ${hint.textContent}`;
        guess.focus();
        guess.select();
        return;
    }

    feedback.textContent = `Correct! The song is ${song.title}.`;
    feedback.classList.add("correct");
    reward.hidden = false;
    finishRound();
});

next.addEventListener("click", () => {
    round = (round + 1) % roundsPerGame;
    showRound();
    guess.focus();
});

showRound();
