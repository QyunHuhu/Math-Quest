"use strict";

/* =========================================================
   MATH QUEST
   1. Game data
   2. Save / load
   3. Audio
   4. Screens & modals
   5. Profiles, stages, heroes
   6. Questions & hints
   7. Tutorial
   8. Battle
   9. Event binding & startup
   ========================================================= */

const $ = (id) => document.getElementById(id);

/* ---------- 1. GAME DATA ---------- */

const STORAGE_KEY = "math_quest_save_v1"; // same key, so existing saves keep working
const SAVE_VERSION = 2;
const BATTLE_SCREENS = ["screen-battle", "screen-victory", "screen-lose"];

const ENEMY_STATS = {
  enemy_captain:       { name: "CAPTAIN",       hearts: 5, attack: 1 }, // short tutorial fight
  enemy_slime:         { name: "SLIME",         hearts: 3, attack: 1 },
  enemy_goblin:        { name: "GOBLIN",        hearts: 4, attack: 1 },
  enemy_orc:           { name: "ORC",           hearts: 5, attack: 1 },
  enemy_mushroom:      { name: "MUSHROOM",      hearts: 3, attack: 1 },
  enemy_imp:           { name: "IMP",           hearts: 4, attack: 1 },
  enemy_dragon:        { name: "DRAGON",        hearts: 5, attack: 2 },
  enemy_crab:          { name: "CRAB",          hearts: 4, attack: 1 },
  enemy_seagull:       { name: "SEAGULL",       hearts: 4, attack: 1 },
  enemy_kraken:        { name: "KRAKEN",        hearts: 6, attack: 2 },
  enemy_alpha_slime:   { name: "ALPHA SLIME",   hearts: 5, attack: 1 },
  enemy_hydra:         { name: "HYDRA",         hearts: 6, attack: 2 },
  enemy_skeleton:      { name: "SKELETON",      hearts: 4, attack: 1 },
  enemy_bone_guard:    { name: "BONE GUARD",    hearts: 5, attack: 2 },
  enemy_skeleton_king: { name: "SKELETON KING", hearts: 6, attack: 2 },
  enemy_dark_knight:   { name: "DARK KNIGHT",   hearts: 7, attack: 2 }
};

const STAGES = [
  {
    id: "stage_0", name: "Stage 0: Tutorial (Courtyard)", bg: "assets/backgrounds/bg_courtyard.jpeg",
    op: "+", maxNum: 5,
    levels: [{ enemyId: "enemy_captain", isBoss: false }]
  },
  {
    id: "stage_1", name: "Stage 1: Add to 10 (Forest)", bg: "assets/backgrounds/bg_forest.jpeg",
    op: "+", maxNum: 10,
    levels: [
      { enemyId: "enemy_slime", isBoss: false },
      { enemyId: "enemy_goblin", isBoss: false },
      { enemyId: "enemy_orc", isBoss: true }
    ]
  },
  {
    id: "stage_2", name: "Stage 2: Subtract to 10 (Cave)", bg: "assets/backgrounds/bg_cave.jpeg",
    op: "-", maxNum: 10,
    levels: [
      { enemyId: "enemy_mushroom", isBoss: false },
      { enemyId: "enemy_imp", isBoss: false },
      { enemyId: "enemy_dragon", isBoss: true }
    ]
  },
  {
    id: "stage_3", name: "Stage 3: Add to 20 (Seaside)", bg: "assets/backgrounds/bg_seaside.jpeg",
    op: "+", maxNum: 20,
    levels: [
      { enemyId: "enemy_crab", isBoss: false },
      { enemyId: "enemy_seagull", isBoss: false },
      { enemyId: "enemy_kraken", isBoss: true }
    ]
  },
  {
    id: "stage_4", name: "Stage 4: Subtract to 20 (Island)", bg: "assets/backgrounds/bg_island.jpeg",
    op: "-", maxNum: 20,
    levels: [
      { enemyId: "enemy_slime", isBoss: false },
      { enemyId: "enemy_alpha_slime", isBoss: false },
      { enemyId: "enemy_hydra", isBoss: true }
    ]
  },
  {
    id: "stage_5", name: "Stage 5: Add to 100 (Dark Castle)", bg: "assets/backgrounds/bg_darkcastle.jpeg",
    op: "+", maxNum: 100,
    levels: [
      { enemyId: "enemy_skeleton", isBoss: false },
      { enemyId: "enemy_bone_guard", isBoss: false },
      { enemyId: "enemy_skeleton_king", isBoss: true }
    ]
  },
  {
    id: "stage_6", name: "Stage 6: Subtract to 100 (Throne)", bg: "assets/backgrounds/bg_throne.jpeg",
    op: "-", maxNum: 100,
    levels: [
      { enemyId: "enemy_skeleton", isBoss: false },
      { enemyId: "enemy_bone_guard", isBoss: false },
      { enemyId: "enemy_dark_knight", isBoss: true }
    ]
  }
];

const HEROES = [
  { id: "hero_knight", folder: "hero_knight", name: "KNIGHT", hearts: 5, attack: 1, weaponIcon: "assets/ui/icon_sword.png" },
  { id: "hero_wizard", folder: "hero_wizard", name: "WIZARD", hearts: 3, attack: 3, weaponIcon: "assets/ui/icon_fireball.png" },
  { id: "hero_archer", folder: "hero_archer", name: "ARCHER", hearts: 4, attack: 2, weaponIcon: "assets/ui/icon_arrow.png" }
];

/* ---------- 2. SAVE / LOAD ---------- */

const DEFAULT_STATE = {
  version: SAVE_VERSION,
  musicOn: true,
  activeProfileId: null,
  selectedStageId: "stage_0",
  selectedLevelIndex: 0,
  selectedHeroId: "hero_knight",
  profiles: []
};

function cloneDefaultState() {
  return JSON.parse(JSON.stringify(DEFAULT_STATE));
}

function newId() {
  return crypto.randomUUID
    ? crypto.randomUUID()
    : `profile_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeProfile(p) {
  if (!p || typeof p !== "object") return null;
  const unlocked = Number.isInteger(p.unlockedStageIndex) ? p.unlockedStageIndex : 0;
  return {
    id: typeof p.id === "string" && p.id ? p.id : newId(),
    name: String(p.name || "PLAYER").slice(0, 16),
    unlockedStageIndex: Math.min(Math.max(0, unlocked), STAGES.length - 1),
    starsByStage: p.starsByStage && typeof p.starsByStage === "object" ? p.starsByStage : {}
  };
}

function loadGameState() {
  const fresh = cloneDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      saveGameState(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return fresh;

    const state = { ...fresh, ...parsed, version: SAVE_VERSION };
    state.profiles = (Array.isArray(parsed.profiles) ? parsed.profiles : [])
      .map(normalizeProfile)
      .filter(Boolean);
    if (!state.profiles.some((p) => p.id === state.activeProfileId)) {
      state.activeProfileId = null;
    }
    return state;
  } catch (err) {
    console.warn("Could not read saved state, using defaults:", err);
    return fresh;
  }
}

function saveGameState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn("Could not save state to localStorage:", err);
  }
}

let gameState = loadGameState();

function getActiveProfile() {
  return (
    gameState.profiles.find((p) => p.id === gameState.activeProfileId) || {
      id: null,
      name: "GUEST",
      unlockedStageIndex: 0,
      starsByStage: {}
    }
  );
}

/* ---------- 3. AUDIO ---------- */

const MUSIC_TRACKS = {
  menu: "assets/audio/music_magic_fantasy_fairytale.mp3",
  battle: "assets/audio/music_adventure_fantasy_quest.mp3"
};

const bgMusic = new Audio(MUSIC_TRACKS.menu);
bgMusic.loop = true;
bgMusic.volume = 0.45;
let currentMusicTrack = "menu";

const sfxCache = {};
function playSfx(name) {
  try {
    const base = (sfxCache[name] ??= new Audio(`assets/audio/sfx_${name}.WAV`));
    base.cloneNode().play().catch(() => {});
  } catch (err) {
    /* sound is optional */
  }
}

function setMusicTrack(trackKey) {
  const changed = currentMusicTrack !== trackKey;
  currentMusicTrack = trackKey;

  if (changed) {
    bgMusic.src = MUSIC_TRACKS[trackKey] || MUSIC_TRACKS.menu;
    bgMusic.load();
  }

  if (gameState.musicOn) {
    bgMusic.play().catch(() => {});
  } else {
    bgMusic.pause();
  }
}

function syncMusic() {
  setMusicTrack(currentMusicTrack);
  $("btn-music-toggle").textContent = gameState.musicOn ? "ON" : "OFF";
}

/* ---------- 4. SCREENS & MODALS ---------- */

function showScreen(screenId) {
  document.querySelectorAll(".screen").forEach((sec) => {
    sec.classList.toggle("active", sec.id === screenId);
  });
  // Only battle-related screens keep the stage background.
  if (!BATTLE_SCREENS.includes(screenId)) {
    $("game-app").style.backgroundImage = "";
  }
  setMusicTrack(screenId === "screen-battle" ? "battle" : "menu");
}

let lastFocus = null;
let pendingDeleteProfileId = null;

function isModalOpen() {
  return !$("modal-backdrop").classList.contains("hidden");
}

function openModal(modalId) {
  lastFocus = document.activeElement;
  const backdrop = $("modal-backdrop");
  backdrop.classList.remove("hidden");
  backdrop.querySelectorAll(".modal-card").forEach((card) => {
    card.classList.toggle("hidden", card.id !== modalId);
  });
  const firstBtn = $(modalId).querySelector("button");
  if (firstBtn) firstBtn.focus();
}

function closeModals() {
  const backdrop = $("modal-backdrop");
  backdrop.classList.add("hidden");
  backdrop.querySelectorAll(".modal-card").forEach((card) => card.classList.add("hidden"));
  pendingDeleteProfileId = null;

  if (lastFocus && lastFocus.isConnected) lastFocus.focus();
  lastFocus = null;

  // Closing the hint puts the heroes back to idle.
  if (battleState && !battleState.locked && $("screen-battle").classList.contains("active")) {
    setSprites("idle", "idle");
  }
}

/* ---------- 5. PROFILES, STAGES, HEROES ---------- */

function renderProfiles() {
  const listEl = $("profile-list");
  listEl.replaceChildren();

  gameState.profiles.forEach((profile) => {
    const card = document.createElement("div");
    card.className = "list-card profile-card";

    const selectBtn = document.createElement("button");
    selectBtn.type = "button";
    selectBtn.className = "profile-select-area";

    const nameEl = document.createElement("strong");
    nameEl.textContent = profile.name; // textContent: names are never treated as HTML
    const stageEl = document.createElement("span");
    stageEl.textContent =
      profile.unlockedStageIndex === 0 ? "Stage 0 (Tutorial)" : `Stage ${profile.unlockedStageIndex}`;
    selectBtn.append(nameEl, stageEl);

    selectBtn.addEventListener("click", () => {
      gameState.activeProfileId = profile.id;
      saveGameState(gameState);
      renderStages();
      showScreen("screen-stage");
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn-delete-profile";
    delBtn.setAttribute("aria-label", `Delete ${profile.name}`);
    delBtn.textContent = "DELETE";
    delBtn.addEventListener("click", () => {
      pendingDeleteProfileId = profile.id;
      $("delete-profile-title").textContent = `Delete ${profile.name}?`;
      openModal("modal-delete-profile");
    });

    card.append(selectBtn, delBtn);
    listEl.appendChild(card);
  });

  const addBtn = document.createElement("button");
  addBtn.type = "button";
  addBtn.className = "list-card add-player-btn";
  addBtn.textContent = "NEW PLAYER";
  addBtn.addEventListener("click", () => {
    $("new-player-box").classList.remove("hidden");
    $("new-player-name").focus();
  });
  listEl.appendChild(addBtn);
}

function closeNewPlayerBox() {
  $("new-player-name").value = "";
  $("new-player-box").classList.add("hidden");
}

function createPlayer() {
  const name = $("new-player-name").value.trim().toUpperCase();
  if (!name) return;

  const profile = { id: newId(), name, unlockedStageIndex: 0, starsByStage: {} };
  gameState.profiles.push(profile);
  gameState.activeProfileId = profile.id;
  saveGameState(gameState);

  closeNewPlayerBox();
  renderProfiles();
}

function renderStages() {
  const listEl = $("stage-list");
  listEl.replaceChildren();
  const profile = getActiveProfile();

  STAGES.forEach((stage, idx) => {
    const isUnlocked = idx <= profile.unlockedStageIndex;
    const total = stage.levels.length;
    const bossName = ENEMY_STATS[stage.levels[total - 1].enemyId].name;
    const stars = profile.starsByStage[stage.id] || 0;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `list-card ${isUnlocked ? "" : "locked-card"}`;
    btn.disabled = !isUnlocked;

    // Everything interpolated here comes from the constants above, not from the player.
    btn.innerHTML = isUnlocked
      ? `<strong>${stage.name}</strong>
         <span>${total === 1 ? "Tutorial" : `${total} Levels`} • Final: ${bossName}</span>
         ${stars ? `<span class="stage-stars" aria-label="${stars} of 3 stars">${"★".repeat(stars)}${"☆".repeat(3 - stars)}</span>` : ""}`
      : `<strong>${stage.name}</strong>
         <span><img src="assets/ui/icon_lock.png" alt="" class="inline-icon" /> Locked</span>`;

    if (isUnlocked) {
      btn.addEventListener("click", () => {
        gameState.selectedStageId = stage.id;
        gameState.selectedLevelIndex = 0;
        saveGameState(gameState);
        renderHeroes();
        showScreen("screen-hero");
      });
    }
    listEl.appendChild(btn);
  });
}

function renderHeroes() {
  const listEl = $("hero-list");
  listEl.replaceChildren();

  HEROES.forEach((hero) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "list-card hero-card";

    const hearts = `<img src="assets/ui/icon_heart.png" alt="" class="inline-icon" />`.repeat(hero.hearts);
    const attack = `<img src="${hero.weaponIcon}" alt="" class="inline-icon" />`.repeat(hero.attack);

    btn.innerHTML = `
      <img src="assets/characters/${hero.folder}/idle.png" alt="" class="hero-thumb" />
      <div class="hero-meta">
        <strong>${hero.name}</strong>
        <div class="hero-stat"><span class="hero-stat-label">Hearts:</span>${hearts} (${hero.hearts})</div>
        <div class="hero-stat"><span class="hero-stat-label">Attack:</span>${attack} (${hero.attack})</div>
      </div>`;

    btn.addEventListener("click", () => {
      gameState.selectedHeroId = hero.id;
      saveGameState(gameState);
      startBattle();
    });
    listEl.appendChild(btn);
  });
}

/* ---------- 6. QUESTIONS & HINTS ---------- */

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Wrong answers are common mistakes, kept inside the stage's number range.
function makeChoices(a, b, op, answer, maxNum) {
  const isValid = (n) => Number.isInteger(n) && n >= 0 && n <= maxNum && n !== answer;
  const wrongOp = op === "+" ? Math.abs(a - b) : a + b; // used the wrong operation
  const pool = [answer + 1, answer - 1, answer + 2, answer - 2, wrongOp];
  if (maxNum >= 100) pool.push(answer + 10, answer - 10); // tens-digit slips

  const choices = new Set([answer]);
  shuffleArray([...new Set(pool)].filter(isValid)).forEach((n) => {
    if (choices.size < 4) choices.add(n);
  });
  for (let n = 0; choices.size < 4 && n <= maxNum; n++) {
    if (isValid(n)) choices.add(n); // fallback so we always have 4 choices
  }
  return shuffleArray([...choices]);
}

function generateQuestion(stage) {
  let a, b, answer;
  if (stage.op === "-") {
    a = randomInt(2, stage.maxNum);
    b = randomInt(1, a - 1);
    answer = a - b;
  } else {
    a = randomInt(1, Math.max(1, stage.maxNum - 1));
    b = randomInt(1, stage.maxNum - a);
    answer = a + b;
  }

  return {
    a,
    b,
    op: stage.op,
    prompt: `${a} ${stage.op} ${b} = ?`,
    answer,
    choices: makeChoices(a, b, stage.op, answer, stage.maxNum),
    hint:
      stage.op === "+"
        ? `Start at ${a} and count forward ${b} more.`
        : `Start at ${a} and count backward ${b} steps.`
  };
}

function hintPiece(className, text) {
  const el = document.createElement("span");
  el.className = className;
  el.textContent = text;
  return el;
}

// Up to 20 → numbered counters. Above 20 → blocks of ten plus single counters.
function fillHintGroup(group, count, extraClass = "") {
  if (count > 20) {
    for (let i = 0; i < Math.floor(count / 10); i++) {
      group.appendChild(hintPiece(`hint-block ${extraClass}`, "10"));
    }
    for (let i = 0; i < count % 10; i++) {
      group.appendChild(hintPiece(`hint-token ${extraClass}`, ""));
    }
  } else {
    for (let i = 0; i < count; i++) {
      group.appendChild(hintPiece(`hint-token ${extraClass}`, i + 1));
    }
  }
}

function renderHintVisual(question) {
  const visualEl = $("hint-visual");
  visualEl.replaceChildren();
  const { a, b, op } = question;

  const makeGroup = (count, extraClass) => {
    const group = document.createElement("div");
    group.className = "hint-group";
    fillHintGroup(group, count, extraClass);
    return group;
  };
  const sign = (text) => hintPiece("hint-plus", text);

  if (op === "+") {
    visualEl.append(makeGroup(a, ""), sign("+"), makeGroup(b, "token-second"));
  } else if (a > 20) {
    visualEl.append(makeGroup(a, ""), sign("−"), makeGroup(b, "token-removed"));
  } else {
    const group = document.createElement("div");
    group.className = "hint-group";
    for (let i = 0; i < a; i++) {
      group.appendChild(hintPiece(`hint-token ${i >= a - b ? "token-removed" : ""}`, i + 1));
    }
    visualEl.appendChild(group);
  }
}

/* ---------- 7. TUTORIAL ---------- */

const niceName = (s) => s.charAt(0) + s.slice(1).toLowerCase();

const TUTORIAL_STEPS = {
  attack_intro: {
    badge: "TUTORIAL 1/3",
    text: (enemy) => `Attack Round! Your hero glows first. Pick the right math answer to hit ${niceName(enemy)}.`,
    targetSelector: "#hero-slot"
  },
  defend_intro: {
    badge: "TUTORIAL 2/3",
    text: (enemy) => `Defend Round! Answer right to block ${niceName(enemy)}'s attack and keep your hearts.`,
    targetSelector: "#enemy-slot"
  },
  hint_tip: {
    badge: "TUTORIAL 3/3",
    text: () => "Stuck? Tap HINT to see counting tokens before you choose an answer.",
    targetSelector: "#btn-hint"
  }
};

function clearTutorialHighlight() {
  document.querySelectorAll(".tutorial-highlight").forEach((el) => el.classList.remove("tutorial-highlight"));
}

function showTutorialStep(stepKey) {
  if (!battleState || battleState.stage.id !== "stage_0" || battleState.tutorialSkipped) return;
  if (battleState.tutorialShown.has(stepKey)) return;

  const step = TUTORIAL_STEPS[stepKey];
  if (!step) return;

  battleState.tutorialShown.add(stepKey);
  battleState.tutorialPaused = true;

  clearTutorialHighlight();
  const target = document.querySelector(step.targetSelector);
  if (target) target.classList.add("tutorial-highlight");

  $("tutorial-step-badge").textContent = step.badge;
  $("tutorial-text").textContent = step.text(battleState.enemyName);
  $("tutorial-callout").classList.remove("hidden");
}

function dismissTutorialStep() {
  clearTutorialHighlight();
  $("tutorial-callout").classList.add("hidden");
  if (battleState) battleState.tutorialPaused = false;
}

/* ---------- 8. BATTLE ---------- */

let battleState = null;
let turnTimers = [];

// Schedules a step of the current turn; every pending step can be cancelled at once.
function later(fn, ms) {
  turnTimers.push(setTimeout(fn, ms));
}

function clearTurnTimers() {
  turnTimers.forEach(clearTimeout);
  turnTimers = [];
}

const spriteCache = new Map();

function preloadSprite(src) {
  if (spriteCache.has(src)) return spriteCache.get(src);
  const img = new Image();
  img.decoding = "async";
  img.src = src;
  spriteCache.set(src, img);
  return img;
}

function preloadBattleSprites(heroFolder, enemyId) {
  ["idle", "attack", "hurt", "think", "win", "lose"].forEach((expr) => {
    preloadSprite(`assets/characters/${heroFolder}/${expr}.png`);
    preloadSprite(`assets/characters/${enemyId}/${expr}.png`);
  });
}

function setSprites(heroExpr, enemyExpr) {
  if (!battleState) return;
  const heroSrc = `assets/characters/${battleState.hero.folder}/${heroExpr}.png`;
  const enemySrc = `assets/characters/${battleState.enemyId}/${enemyExpr}.png`;
  preloadSprite(heroSrc);
  preloadSprite(enemySrc);

  const heroEl = $("hero-sprite");
  const enemyEl = $("enemy-sprite");
  heroEl.src = heroSrc;
  enemyEl.src = enemySrc;
  if (heroEl.decode) heroEl.decode().catch(() => {});
  if (enemyEl.decode) enemyEl.decode().catch(() => {});
}

function renderHearts(containerId, current, max) {
  const el = $(containerId);
  el.replaceChildren();
  for (let i = 0; i < max; i++) {
    const img = document.createElement("img");
    img.src = "assets/ui/icon_heart.png";
    img.alt = "Heart";
    img.className = `hud-heart ${i >= current ? "lost-heart" : ""}`;
    el.appendChild(img);
  }
}

const isAttackRound = () => battleState.round % 2 === 1;

function getSelectedStage() {
  return STAGES.find((s) => s.id === gameState.selectedStageId) || STAGES[0];
}

function getSelectedHero() {
  return HEROES.find((h) => h.id === gameState.selectedHeroId) || HEROES[0];
}

function startBattle() {
  clearTurnTimers();
  const stage = getSelectedStage();
  const hero = getSelectedHero();
  const levelIndex = Math.min(gameState.selectedLevelIndex || 0, stage.levels.length - 1);
  const levelData = stage.levels[levelIndex];
  const enemy = ENEMY_STATS[levelData.enemyId];

  preloadBattleSprites(hero.folder, levelData.enemyId);
  dismissTutorialStep();

  battleState = {
    stage,
    hero,
    levelIndex,
    enemyId: levelData.enemyId,
    enemyName: enemy.name,
    enemyAttack: enemy.attack,
    isBoss: levelData.isBoss,
    round: 1,
    heroHearts: hero.hearts,
    heroMaxHearts: hero.hearts,
    enemyHearts: enemy.hearts,
    enemyMaxHearts: enemy.hearts,
    currentQuestion: null,
    locked: false,
    tutorialShown: new Set(),
    tutorialSkipped: false,
    tutorialPaused: false
  };

  $("game-app").style.backgroundImage = `url("${stage.bg}")`;
  $("hero-hud-name").textContent = hero.name;
  $("enemy-hud-name").textContent = levelData.isBoss ? `${enemy.name} (BOSS)` : enemy.name;

  loadNextQuestion();
  showScreen("screen-battle");
}

function loadNextQuestion() {
  battleState.currentQuestion = generateQuestion(battleState.stage);
  battleState.locked = false;

  if (battleState.stage.id === "stage_0") {
    if (battleState.round === 1) showTutorialStep("attack_intro");
    else if (battleState.round === 2) showTutorialStep("defend_intro");
    else if (battleState.round === 3) showTutorialStep("hint_tip");
  }

  const attack = isAttackRound();
  $("btn-acknowledge").classList.add("hidden");
  $("btn-hint").disabled = false;
  $("round-indicator").textContent = `ROUND ${battleState.round}`;

  const phaseEl = $("phase-indicator");
  phaseEl.textContent = attack ? "ATTACK" : "DEFEND";
  phaseEl.classList.toggle("phase-attack", attack);
  phaseEl.classList.toggle("phase-defend", !attack);

  $("hero-sprite").classList.toggle("active-hero", attack);
  $("enemy-sprite").classList.toggle("active-enemy", !attack);
  const panel = document.querySelector(".question-panel");
  panel.classList.toggle("turn-attack", attack);
  panel.classList.toggle("turn-defend", !attack);
  $("hero-slot").classList.toggle("is-active", attack);
  $("enemy-slot").classList.toggle("is-active", !attack);

  $("question-text").textContent = battleState.currentQuestion.prompt;
  $("hint-text").textContent = battleState.currentQuestion.hint;

  renderHearts("hero-hearts", battleState.heroHearts, battleState.heroMaxHearts);
  renderHearts("enemy-hearts", battleState.enemyHearts, battleState.enemyMaxHearts);
  setSprites("idle", "idle");

  const feedbackEl = $("answer-feedback");
  feedbackEl.textContent = "";
  feedbackEl.classList.add("hidden");
  feedbackEl.classList.remove("is-correct", "is-wrong");

  document.querySelectorAll(".choice-btn").forEach((btn, idx) => {
    const val = battleState.currentQuestion.choices[idx];
    btn.textContent = val;
    btn.value = val;
    btn.disabled = false;
    btn.classList.remove("choice-correct", "choice-wrong");
  });
}

function showFeedback(text, isGood) {
  const el = $("answer-feedback");
  el.textContent = text;
  el.classList.remove("hidden", "is-correct", "is-wrong");
  el.classList.add(isGood ? "is-correct" : "is-wrong");
}

function handleAnswerChoice(selectedValue) {
  if (!battleState || battleState.locked || battleState.tutorialPaused) return;
  battleState.locked = true;
  $("btn-hint").disabled = true;

  const chosen = Number(selectedValue);
  const { a, b, op, answer } = battleState.currentQuestion;
  const isCorrect = chosen === answer;
  const attack = isAttackRound();

  document.querySelectorAll(".choice-btn").forEach((btn) => {
    btn.disabled = true;
    const val = Number(btn.value);
    if (val === answer) btn.classList.add("choice-correct");
    else if (!isCorrect && val === chosen) btn.classList.add("choice-wrong");
  });

  const revealEquation = () => {
    $("question-text").textContent = `${a} ${op} ${b} = ${answer}`;
  };

  playSfx(isCorrect ? "correct" : "wrong");

  if (attack) {
    if (isCorrect) {
      battleState.enemyHearts = Math.max(0, battleState.enemyHearts - battleState.hero.attack);
      setSprites("attack", "hurt");
      later(() => playSfx("hurt"), 220); // lets the "correct" chime finish first
      showFeedback("Nice hit!", true);
    } else {
      // A missed attack costs nobody a heart.
      setSprites("think", "idle");
      revealEquation();
      showFeedback(`Missed! The answer is ${answer}.`, false);
    }
  } else if (isCorrect) {
    setSprites("win", "idle");
    showFeedback("Blocked!", true);
  } else {
    battleState.heroHearts = Math.max(0, battleState.heroHearts - battleState.enemyAttack);
    setSprites("hurt", "attack");
    later(() => playSfx("hurt"), 220);
    revealEquation();
    showFeedback(`Not quite! The answer is ${answer}.`, false);
  }

  renderHearts("hero-hearts", battleState.heroHearts, battleState.heroMaxHearts);
  renderHearts("enemy-hearts", battleState.enemyHearts, battleState.enemyMaxHearts);

  if (isCorrect) {
    // Hit pose first, then both sides settle back to idle, then the next round starts.
    later(() => {
      if (battleState && battleState.enemyHearts > 0 && battleState.heroHearts > 0) {
        setSprites("idle", "idle");
      }
    }, 1300);
    later(advanceAfterTurn, 2200);
  } else {
    const ackBtn = $("btn-acknowledge");
    ackBtn.classList.remove("hidden");
    ackBtn.focus();
  }
}

function advanceAfterTurn() {
  if (!battleState) return;
  clearTurnTimers();

  if (battleState.enemyHearts <= 0) {
    setSprites("win", "lose");
    playSfx("win");
    completeStageVictory();
    showScreen("screen-victory");
    return;
  }

  if (battleState.heroHearts <= 0) {
    setSprites("lose", "win");
    playSfx("lose");
    showScreen("screen-lose");
    return;
  }

  battleState.round += 1;
  loadNextQuestion();
}

function completeStageVictory() {
  const profile = getActiveProfile();
  const { stage, levelIndex } = battleState;
  const isLastLevel = levelIndex >= stage.levels.length - 1;
  const victoryMsg = $("victory-message");
  const nextBtn = $("btn-victory-next");

  if (!isLastLevel) {
    victoryMsg.textContent = `Level ${levelIndex + 1} clear! Ready for the next enemy?`;
    nextBtn.textContent = "NEXT LEVEL";
    return;
  }

  // Stars come from the hearts the hero still has after the final fight.
  const ratio = battleState.heroHearts / battleState.heroMaxHearts;
  const stars = ratio >= 1 ? 3 : ratio >= 0.5 ? 2 : 1;
  const currentIdx = STAGES.findIndex((s) => s.id === stage.id);

  if (profile.id) {
    if (currentIdx + 1 > profile.unlockedStageIndex) {
      profile.unlockedStageIndex = Math.min(STAGES.length - 1, currentIdx + 1);
    }
    profile.starsByStage[stage.id] = Math.max(profile.starsByStage[stage.id] || 0, stars);
    saveGameState(gameState);
  }

  victoryMsg.textContent = `${stage.name} clear! ${"★".repeat(stars)}${"☆".repeat(3 - stars)} Amazing math skills!`;
  nextBtn.textContent = STAGES[currentIdx + 1] ? "NEXT STAGE" : "STAGES";
}

function quitToStages() {
  clearTurnTimers();
  battleState = null; // a pending turn timer can no longer fire into a dead battle
  closeModals();
  renderStages();
  showScreen("screen-stage");
}

/* ---------- 9. EVENT BINDING & STARTUP ---------- */

function bindMenuAndProfileEvents() {
  $("btn-play").addEventListener("click", () => {
    syncMusic();
    renderProfiles();
    showScreen("screen-profile");
  });

  $("btn-setting").addEventListener("click", () => {
    syncMusic();
    openModal("modal-setting");
  });

  $("btn-credit").addEventListener("click", () => openModal("modal-credit"));

  $("btn-music-toggle").addEventListener("click", () => {
    gameState.musicOn = !gameState.musicOn;
    saveGameState(gameState);
    syncMusic();
    if (gameState.musicOn) playSfx("click");
  });

  document.querySelectorAll(".btn-close-modal").forEach((btn) => btn.addEventListener("click", closeModals));

  $("btn-save-player").addEventListener("click", createPlayer);
  $("btn-cancel-player").addEventListener("click", closeNewPlayerBox);
  $("new-player-name").addEventListener("keydown", (e) => {
    if (e.key === "Enter") createPlayer();
  });

  $("btn-profile-back").addEventListener("click", () => {
    $("new-player-box").classList.add("hidden");
    showScreen("screen-menu");
  });

  $("btn-delete-yes").addEventListener("click", () => {
    if (!pendingDeleteProfileId) return;
    const id = pendingDeleteProfileId;
    gameState.profiles = gameState.profiles.filter((p) => p.id !== id);
    if (gameState.activeProfileId === id) gameState.activeProfileId = null;
    saveGameState(gameState);
    closeModals();
    renderProfiles();
  });

  $("btn-delete-no").addEventListener("click", closeModals);
}

function bindStageAndHeroEvents() {
  $("btn-stage-back").addEventListener("click", () => {
    renderProfiles();
    showScreen("screen-profile");
  });

  $("btn-hero-back").addEventListener("click", () => {
    renderStages();
    showScreen("screen-stage");
  });
}

function bindBattleAndEndEvents() {
  document.querySelectorAll(".choice-btn").forEach((btn) => {
    btn.addEventListener("click", () => handleAnswerChoice(btn.value));
  });

  $("btn-tutorial-next").addEventListener("click", dismissTutorialStep);
  $("btn-tutorial-skip").addEventListener("click", () => {
    if (battleState) battleState.tutorialSkipped = true;
    dismissTutorialStep();
  });

  $("btn-acknowledge").addEventListener("click", () => {
    $("btn-acknowledge").classList.add("hidden");
    advanceAfterTurn();
  });

  $("btn-hint").addEventListener("click", () => {
    if (!battleState || battleState.locked) return;
    setSprites("think", "idle");
    renderHintVisual(battleState.currentQuestion);
    openModal("modal-hint");
  });

  $("btn-quit").addEventListener("click", () => openModal("modal-quit"));
  $("btn-quit-no").addEventListener("click", closeModals);
  $("btn-quit-yes").addEventListener("click", quitToStages);

  $("btn-victory-menu").addEventListener("click", () => showScreen("screen-menu"));

  $("btn-victory-next").addEventListener("click", () => {
    if (!battleState) return;
    const stage = battleState.stage;

    if (battleState.levelIndex < stage.levels.length - 1) {
      gameState.selectedLevelIndex = battleState.levelIndex + 1;
      saveGameState(gameState);
      startBattle();
      return;
    }

    const nextStage = STAGES[STAGES.findIndex((s) => s.id === stage.id) + 1];
    if (nextStage) {
      gameState.selectedStageId = nextStage.id;
      gameState.selectedLevelIndex = 0;
      saveGameState(gameState);
      startBattle();
    } else {
      renderStages();
      showScreen("screen-stage");
    }
  });

  $("btn-lose-menu").addEventListener("click", () => showScreen("screen-menu"));
  $("btn-lose-retry").addEventListener("click", startBattle);
}

function bindGlobalEvents() {
  // One click sound for every button except answers (they play correct/wrong) and the music switch.
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (btn && !btn.disabled && !btn.classList.contains("choice-btn") && btn.id !== "btn-music-toggle") {
      playSfx("click");
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isModalOpen()) {
      closeModals();
      return;
    }
    if (e.target.tagName === "INPUT" || isModalOpen()) return;

    // Keys 1–4 pick an answer during a battle.
    if ($("screen-battle").classList.contains("active") && /^[1-4]$/.test(e.key)) {
      document.querySelectorAll(".choice-btn")[Number(e.key) - 1].click();
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) bgMusic.pause();
    else if (gameState.musicOn) bgMusic.play().catch(() => {});
  });
}

document.addEventListener("DOMContentLoaded", () => {
  bindMenuAndProfileEvents();
  bindStageAndHeroEvents();
  bindBattleAndEndEvents();
  bindGlobalEvents();
  showScreen("screen-menu");
});