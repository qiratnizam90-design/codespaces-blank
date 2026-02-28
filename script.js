// Number Guessing Game
// - Generates a random number based on difficulty
// - Validates input, shows feedback, counts attempts
// - Supports difficulty levels, restart, web-audio tones, and localStorage high score

(() => {
  // DOM refs
  const guessForm = document.getElementById('guess-form');
  const guessInput = document.getElementById('guess-input');
  const guessBtn = document.getElementById('guess-btn');
  const feedbackEl = document.getElementById('feedback');
  const attemptsEl = document.getElementById('attempts');
  const restartBtn = document.getElementById('restart-btn');
  const difficultySelect = document.getElementById('difficulty');
  const highscoreEl = document.getElementById('highscore');

  // Game state
  let min = 1, max = 100; // default medium
  let target = null;
  let attempts = 0;
  let gameOver = false;

  // Web Audio context for simple sounds (no external files)
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const audioCtx = AudioCtx ? new AudioCtx() : null;

  // Utility: play tone
  function playTone(freq = 440, time = 0.12, type = 'sine') {
    if (!audioCtx) return;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.value = 0.0001;
    o.connect(g);
    g.connect(audioCtx.destination);
    const now = audioCtx.currentTime;
    g.gain.exponentialRampToValueAtTime(0.12, now + 0.01);
    o.start(now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + time);
    o.stop(now + time + 0.02);
  }

  function playWin() { playTone(880, 0.25, 'sine'); playTone(1320, 0.18, 'triangle'); }
  function playLose() { playTone(180, 0.14, 'sawtooth'); }

  // Random integer in range [min, max]
  function randInt(minV, maxV) {
    return Math.floor(Math.random() * (maxV - minV + 1)) + minV;
  }

  // Load high score from localStorage for current difficulty
  function getHighScoreKey() {
    return `ngg_highscore_${difficultySelect.value}`;
  }
  function loadHighScore() {
    const key = getHighScoreKey();
    const val = localStorage.getItem(key);
    highscoreEl.textContent = val ? `${val} attempt${+val>1?'s':''}` : '—';
  }
  function trySetHighScore(attemptsCount) {
    const key = getHighScoreKey();
    const cur = parseInt(localStorage.getItem(key), 10);
    if (!cur || attemptsCount < cur) {
      localStorage.setItem(key, attemptsCount);
      loadHighScore();
      return true;
    }
    return false;
  }

  // Set difficulty ranges
  function setDifficulty(value) {
    if (value === 'easy') { min = 1; max = 50; }
    else if (value === 'medium') { min = 1; max = 100; }
    else if (value === 'hard') { min = 1; max = 500; }
  }

  // Initialize or restart game
  function initGame(opts = {}) {
    setDifficulty(difficultySelect.value);
    target = randInt(min, max);
    attempts = 0;
    gameOver = false;
    attemptsEl.textContent = attempts;
    feedbackEl.className = 'feedback';
    feedbackEl.textContent = `Guess a number between ${min} and ${max}.`;
    feedbackEl.classList.add('visible');
    guessInput.value = '';
    guessInput.placeholder = `1 — ${max}`;
    loadHighScore();
  }

  // Validate user input (non-empty, integer, within range)
  function validateGuess(value) {
    if (!value && value !== 0) return 'Please enter a number.';
    // allow whitespace trimmed
    value = value.toString().trim();
    if (value === '') return 'Please enter a number.';
    if (!/^[-+]?\d+$/.test(value)) return 'Only whole numbers are allowed.';
    const n = Number(value);
    if (Number.isNaN(n)) return 'Invalid number.';
    if (n < min || n > max) return `Enter a number between ${min} and ${max}.`;
    return null;
  }

  // Update feedback message with fade-in
  function setFeedback(message, level = 'info') {
    feedbackEl.textContent = message;
    feedbackEl.classList.remove('success', 'danger', 'warn');
    if (level === 'success') feedbackEl.classList.add('success');
    if (level === 'danger') feedbackEl.classList.add('danger');
    if (level === 'warn') feedbackEl.classList.add('warn');
    // Trigger visible class for CSS transitions
    requestAnimationFrame(() => feedbackEl.classList.add('visible'));
  }

  // Main check handler
  function checkGuess(raw) {
    if (gameOver) return;
    const err = validateGuess(raw);
    if (err) { setFeedback(err, 'danger'); playLose(); return; }
    const n = Number(raw);
    attempts += 1;
    attemptsEl.textContent = attempts;
    if (n === target) {
      setFeedback('Correct! 🎉', 'success');
      playWin();
      gameOver = true;
      const improved = trySetHighScore(attempts);
      if (improved) setFeedback(`Correct! New high score: ${attempts} attempt${attempts>1?'s':''} 🎉`, 'success');
    } else if (n > target) {
      setFeedback('Too High', 'warn');
      playTone(220, 0.08, 'sawtooth');
    } else {
      setFeedback('Too Low', 'warn');
      playTone(330, 0.08, 'sine');
    }
  }

  // Event listeners
  guessForm.addEventListener('submit', (e) => {
    e.preventDefault();
    checkGuess(guessInput.value);
    guessInput.focus();
  });

  restartBtn.addEventListener('click', (e) => {
    e.preventDefault();
    initGame();
  });

  difficultySelect.addEventListener('change', () => initGame());

  // keyboard: allow Enter on input (form handles it), clear on Escape
  guessInput.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { guessInput.value = ''; guessInput.focus(); }
  });

  // Init on load
  initGame();
})();
