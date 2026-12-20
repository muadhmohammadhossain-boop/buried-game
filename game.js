(() => {
  "use strict";

  const shell = document.querySelector(".game-shell");
  const canvas = document.getElementById("scene");
  const ctx = canvas.getContext("2d");
  const $ = id => document.getElementById(id);
  const views = {
    intro: $("intro"),
    play: $("play"),
    result: $("result"),
    ending: $("ending")
  };

  const rounds = [
    {
      prompt: "Name a video game you'd want for Christmas",
      answers: [
        ["GTA 6", 22], ["Minecraft", 25], ["Roblox", 18], ["Fortnite", 20],
        ["The Legend of Zelda", 42], ["Outer Wilds", 77], ["Chants of Sennaar", 84],
        ["Moon Remix RPG Adventure", 91], ["Mizzurna Falls", 96], ["Barkley Shut Up and Jam Gaiden", 98]
      ],
      examples: ["Minecraft", "Outer Wilds", "Mizzurna Falls"]
    },
    {
      prompt: "Name a mythical creature besides a dragon",
      answers: [
        ["Unicorn", 27], ["Phoenix", 40], ["Mermaid", 30], ["Griffin", 48],
        ["Bunyip", 80], ["Ammit", 86], ["Wolpertinger", 91], ["Ahuizotl", 95],
        ["The Nuckelavee", 94]
      ],
      examples: ["Phoenix", "Bunyip", "Wolpertinger"]
    },
    {
      prompt: "Name an ancient Egyptian god",
      answers: [
        ["Ra", 24], ["Anubis", 48], ["Isis", 36], ["Horus", 39],
        ["Taweret", 72], ["Bes", 78], ["Neith", 81], ["Wepwawet", 91],
        ["Heqet", 94], ["Shezmu", 97]
      ],
      examples: ["Anubis", "Taweret", "Wepwawet"]
    },
    {
      prompt: "Name a board game",
      answers: [
        ["Monopoly", 18], ["Chess", 22], ["Scrabble", 29], ["Catan", 38],
        ["Root", 62], ["Pax Pamir", 82], ["John Company", 88],
        ["The Mushroom Eaters", 95], ["Kremlin", 97]
      ],
      examples: ["Catan", "Root", "Pax Pamir"]
    },
    {
      prompt: "Name an animal that lives in the desert",
      answers: [
        ["Camel", 24], ["Snake", 29], ["Scorpion", 38], ["Fennec fox", 53],
        ["Sand cat", 73], ["Jerboa", 82], ["Addax", 89], ["Dibatag", 96],
        ["Namaqua chameleon", 97]
      ],
      examples: ["Camel", "Fennec fox", "Jerboa"]
    },
    {
      prompt: "Name a constellation",
      answers: [
        ["Orion", 26], ["Ursa Major", 37], ["Cassiopeia", 43], ["Draco", 51],
        ["Lacerta", 80], ["Fornax", 86], ["Mensa", 91], ["Tucana", 94],
        ["Caelum", 97]
      ],
      examples: ["Orion", "Draco", "Lacerta"]
    },
    {
      prompt: "Name an object you'd find in an ancient tomb",
      answers: [
        ["Gold mask", 31], ["Sarcophagus", 42], ["Canopic jar", 68], ["Ushabti", 84],
        ["Faience hippo", 90], ["Ptah-Sokar-Osiris figure", 96],
        ["A blue faience shabti", 98]
      ],
      examples: ["Sarcophagus", "Canopic jar", "Ushabti"]
    }
  ];

  const missionCatalog = [
    { id: "rare", title: "Find a rare answer", detail: "Score 75 or higher once", target: 75, value: s => s.bestScore, unit: "/75" },
    { id: "ultra", title: "Uncover an oddity", detail: "Score 90 or higher once", target: 90, value: s => s.bestScore, unit: "/90" },
    { id: "answers3", title: "Keep exploring", detail: "Submit 3 answers today", target: 3, value: s => s.answers, unit: "/3" },
    { id: "answers7", title: "Finish the expedition", detail: "Answer all 7 questions today", target: 7, value: s => s.answers, unit: "/7" },
    { id: "deep2", title: "Reach the buried halls", detail: "Descend at least 2,000 m today", target: 2000, value: s => s.deepest, unit: "m" },
    { id: "deep4", title: "Go beneath the ruins", detail: "Descend at least 4,000 m today", target: 4000, value: s => s.deepest, unit: "m" },
    { id: "threeRare", title: "Collect three curiosities", detail: "Give 3 answers scoring 65+", target: 3, value: s => s.rareAnswers, unit: "/3" },
    { id: "run", title: "Make the full descent", detail: "Complete one 7-question run", target: 1, value: s => s.runs, unit: "/1" },
    { id: "tomb", title: "Find the Pharaoh", detail: "Reach the tomb in a single run", target: 1, value: s => s.tombs, unit: "/1" }
  ];

  const depthGoal = 6400;
  const questionTimeLimit = 20_000;
  const gameModes = {
    expedition: { title: "EXPEDITION", questions: 7, depthGoal, button: "BEGIN EXPEDITION" },
    daily: { title: "DAILY DESCENT", questions: 5, depthGoal: 4400, button: "START TODAY'S ROUTE" },
    quick: { title: "QUICK BURIAL", questions: 3, depthGoal: 2600, button: "START QUICK RUN" }
  };
  const levels = [
    { depth: 0, name: "DUNE SURFACE" },
    { depth: 1000, name: "SUNKEN STEPS" },
    { depth: 2100, name: "BURIAL GALLERY" },
    { depth: 3200, name: "HALL OF ANUBIS" },
    { depth: 4300, name: "ROYAL CATACOMBS" },
    { depth: 5400, name: "PHARAOH'S CHAMBER" }
  ];
  const storageKey = "buried-daily-missions-v1";

  let roundIndex = 0;
  let selectedMode = "expedition";
  let activeMode = gameModes.expedition;
  let activeRounds = rounds;
  let totalDepth = 0;
  let bestNicheScore = 0;
  let screenDrop = 0;
  let lastResult = null;
  let pendingSuggestion = null;
  let sceneWidth = 0;
  let sceneHeight = 0;
  let sceneDepth = 0;
  let stars = [];
  let dustParticles = [];
  let lastFrameTime = 0;
  let questionTimer = null;
  let questionDeadline = 0;
  let missionState;
  let missionSet = [];
  let saveAvailable = true;

  function localDateKey(date = new Date()) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }

  function hash(value) {
    let result = 2166136261;
    for (let i = 0; i < value.length; i++) result = Math.imul(result ^ value.charCodeAt(i), 16777619);
    return result >>> 0;
  }

  function seededRandom(seed) {
    let value = seed >>> 0;
    return () => {
      value = (value * 1664525 + 1013904223) >>> 0;
      return value / 4294967296;
    };
  }

  function freshMissionState(date = localDateKey()) {
    const random = seededRandom(hash(date));
    const shuffled = [...missionCatalog];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const selected = shuffled.slice(0, 3);
    return {
      date,
      stats: { bestScore: 0, answers: 0, deepest: 0, rareAnswers: 0, runs: 0, tombs: 0 },
      missions: selected.map(mission => mission.id)
    };
  }

  function readMissionState() {
    try {
      const saved = localStorage.getItem(storageKey);
      const parsed = saved ? JSON.parse(saved) : null;
      if (parsed && parsed.date === localDateKey() && parsed.stats && Array.isArray(parsed.missions)) return parsed;
    } catch (error) {
      saveAvailable = false;
      console.warn("Daily mission progress could not be loaded from this browser.", error);
    }
    return freshMissionState();
  }

  function saveMissionState() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(missionState));
      saveAvailable = true;
    } catch (error) {
      saveAvailable = false;
      console.warn("Daily mission progress could not be saved in this browser.", error);
    }
  }

  function refreshDailyMissions() {
    const today = localDateKey();
    if (!missionState || missionState.date !== today) {
      missionState = freshMissionState(today);
      saveMissionState();
    }
    missionSet = missionState.missions.map(id => missionCatalog.find(mission => mission.id === id)).filter(Boolean);
    renderMissions();
  }

  function renderMissions() {
    const list = $("missionList");
    list.replaceChildren();
    let complete = 0;

    missionSet.forEach(mission => {
      const current = Math.min(mission.target, mission.value(missionState.stats));
      const done = current >= mission.target;
      if (done) complete++;

      const item = document.createElement("li");
      item.className = done ? "complete" : "";
      const check = document.createElement("span");
      check.className = "mission-check";
      check.textContent = "✓";
      const copy = document.createElement("span");
      copy.className = "mission-copy";
      copy.append(document.createTextNode(mission.title));
      const detail = document.createElement("small");
      detail.textContent = mission.detail;
      copy.append(detail);
      const progress = document.createElement("span");
      progress.className = "mission-progress";
      progress.textContent = mission.id.startsWith("deep") ? `${current.toLocaleString()}${mission.unit}` : `${current}${mission.unit}`;
      item.append(check, copy, progress);
      list.append(item);
    });

    $("missionCount").textContent = `${complete}/${missionSet.length}`;
    const formattedDate = new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" }).toUpperCase();
    $("missionDate").textContent = formattedDate;
    $("missionDateToday").textContent = formattedDate;
    const featuredMission = missionSet[0];
    if (featuredMission) {
      $("featuredMission").textContent = featuredMission.title;
      $("featuredMissionDetail").textContent = featuredMission.detail;
    }
    const footnote = document.querySelector(".mission-footnote");
    footnote.textContent = saveAvailable
      ? "Progress saves on this device · refreshes at midnight"
      : "Progress is session-only · browser storage unavailable";
  }

  function normalize(value) {
    return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  }

  function scoreAnswer(raw, round) {
    const answer = normalize(raw);
    const match = round.answers.find(([candidate]) => normalize(candidate) === answer);
    return match ? { score: match[1], matched: true } : null;
  }

  function editDistance(left, right) {
    let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
    for (let i = 1; i <= left.length; i++) {
      const current = [i];
      for (let j = 1; j <= right.length; j++) {
        current[j] = Math.min(
          current[j - 1] + 1,
          previous[j] + 1,
          previous[j - 1] + (left[i - 1] === right[j - 1] ? 0 : 1)
        );
      }
      previous = current;
    }
    return previous[right.length];
  }

  function suggestAnswer(raw, round) {
    const answer = normalize(raw);
    let closest = null;
    let closestDistance = Infinity;
    let ambiguous = false;
    for (const [candidate, score] of round.answers) {
      const normalizedCandidate = normalize(candidate);
      if (normalizedCandidate === answer) continue;
      const distance = editDistance(answer, normalizedCandidate);
      if (distance < closestDistance) {
        closest = { answer: candidate, score };
        closestDistance = distance;
        ambiguous = false;
      } else if (distance === closestDistance) {
        ambiguous = true;
      }
    }

    if (!closest || ambiguous) return null;
    const candidateLength = normalize(closest.answer).replace(/\s/g, "").length;
    const maxDistance = candidateLength <= 3 ? 1 : 2;
    return closestDistance <= maxDistance ? closest : null;
  }

  function depthForAnswer(score, round) {
    const chartMaximum = Math.max(...round.answers.map(([, rarity]) => rarity));
    if (score >= chartMaximum) return activeMode.depthGoal;
    const rarityProgress = Math.max(0, (score - 20) / (chartMaximum - 20));
    return Math.max(80, Math.round(activeMode.depthGoal * rarityProgress ** 3));
  }

  function rarityReaction(score) {
    if (score >= 95) return { rank: "MYTHIC", message: "THE PHARAOH STIRS", className: "mythic" };
    if (score >= 85) return { rank: "LEGENDARY", message: "THE TOMB TREMBLES", className: "legendary" };
    if (score >= 70) return { rank: "EPIC", message: "AN ANCIENT SEAL BREAKS", className: "epic" };
    if (score >= 50) return { rank: "RARE", message: "A HIDDEN PASSAGE OPENS", className: "rare" };
    if (score >= 30) return { rank: "UNCOMMON", message: "THE SAND STIRS", className: "uncommon" };
    return { rank: "COMMON", message: "ONLY A FEW GRAINS FALL", className: "common" };
  }

  function showView(name) {
    Object.entries(views).forEach(([key, element]) => element.classList.toggle("hidden", key !== name));
  }

  function clearAnswerFeedback() {
    pendingSuggestion = null;
    $("answerFeedbackText").textContent = "";
    $("answerSuggestionControls").classList.add("hidden");
    $("answerFeedback").classList.add("hidden");
  }

  function clearQuestionTimer() {
    if (questionTimer !== null) window.clearInterval(questionTimer);
    questionTimer = null;
    questionDeadline = 0;
  }

  function updateQuestionTimer() {
    const remaining = Math.max(0, questionDeadline - Date.now());
    const seconds = Math.ceil(remaining / 1000);
    $("timerValue").textContent = String(seconds);
    $("timerFill").style.width = `${remaining / questionTimeLimit * 100}%`;
    document.querySelector(".question-timer").classList.toggle("urgent", remaining <= 5_000);
    if (remaining === 0) timeoutTurn();
  }

  function startQuestionTimer() {
    clearQuestionTimer();
    questionDeadline = Date.now() + questionTimeLimit;
    updateQuestionTimer();
    questionTimer = window.setInterval(updateQuestionTimer, 100);
  }

  function levelForDepth(depth) {
    let index = 0;
    for (let i = 1; i < levels.length; i++) {
      if (depth >= levels[i].depth) index = i;
      else break;
    }
    return index;
  }

  function chooseMode(mode) {
    selectedMode = gameModes[mode] ? mode : "expedition";
    const config = gameModes[selectedMode];
    document.querySelectorAll(".mode-card").forEach(card => {
      const selected = card.dataset.mode === selectedMode;
      card.classList.toggle("selected", selected);
      card.setAttribute("aria-pressed", String(selected));
    });
    $("startButton").innerHTML = `${config.button} <span>↘</span>`;
  }

  function roundsForMode(mode) {
    if (mode === "expedition") return rounds;
    if (mode === "quick") return rounds.slice(0, gameModes.quick.questions);

    const random = seededRandom(hash(`${localDateKey()}:daily-route`));
    const route = [...rounds];
    for (let i = route.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [route[i], route[j]] = [route[j], route[i]];
    }
    return route.slice(0, gameModes.daily.questions);
  }

  function updateHud() {
    $("depth").textContent = `${totalDepth.toLocaleString()} M`;
    $("score").textContent = bestNicheScore.toLocaleString();
    const showingResult = !views.result.classList.contains("hidden") && roundIndex > 0;
    const activeIndex = showingResult ? roundIndex - 1 : roundIndex;
    $("roundLabel").textContent = roundIndex >= activeRounds.length && !showingResult
      ? "DESCENT COMPLETE"
      : `${Math.min(showingResult ? roundIndex : roundIndex + 1, activeRounds.length)} OF ${activeRounds.length}`;
    $("progressDots").replaceChildren();
    for (let i = 0; i < activeRounds.length; i++) {
      const dot = document.createElement("i");
      if (i < activeIndex || (showingResult && i === activeIndex)) dot.className = "done";
      else if (!showingResult && i === activeIndex && roundIndex < activeRounds.length) dot.className = "current";
      $("progressDots").append(dot);
    }
    const depthPercent = Math.min(1, totalDepth / activeMode.depthGoal);
    const levelIndex = levelForDepth(totalDepth);
    const level = levels[levelIndex];
    const nextLevel = levels[levelIndex + 1];
    const levelProgress = nextLevel
      ? (totalDepth - level.depth) / (nextLevel.depth - level.depth)
      : (totalDepth - level.depth) / (activeMode.depthGoal - level.depth);
    $("levelNumber").textContent = `LEVEL ${levelIndex + 1} / ${levels.length}`;
    $("levelName").textContent = level.name;
    $("levelProgress").style.width = `${Math.max(0, Math.min(1, levelProgress)) * 100}%`;
    document.querySelector(".bottom-readout span:last-child b").textContent = `${activeMode.depthGoal.toLocaleString()} M`;
    const shellTop = shell.getBoundingClientRect().top;
    const playBottom = views.play.classList.contains("hidden")
      ? 0
      : views.play.getBoundingClientRect().bottom - shellTop;
    const explorerHeight = $("explorer").getBoundingClientRect().height;
    const readoutTop = document.querySelector(".bottom-readout").getBoundingClientRect().top - shellTop;
    const baseCenter = sceneHeight * .62;
    const firstSafeCenter = Math.max(baseCenter, playBottom + explorerHeight / 2 + 12);
    const lastSafeCenter = Math.max(firstSafeCenter, readoutTop - explorerHeight / 2 - 12);
    const explorerCenter = firstSafeCenter + (lastSafeCenter - firstSafeCenter) * depthPercent;
    screenDrop = explorerCenter - baseCenter;
    shell.style.setProperty("--explorer-depth", `${explorerCenter}px`);
    shell.classList.toggle("deep", levelIndex >= 2);
    $("chamberStatus").textContent = depthPercent >= 1 ? "TOMB FOUND" : level.name;
  }

  function showQuestion() {
    if (roundIndex >= activeRounds.length) {
      finishRun();
      return;
    }
    const question = activeRounds[roundIndex];
    $("questionMeta").textContent = `QUESTION ${String(roundIndex + 1).padStart(2, "0")}  ·  UNEARTH SOMETHING OBSCURE`;
    $("question").textContent = question.prompt;
    $("answer").value = "";
    $("answer").disabled = false;
    $("answer").classList.remove("invalid");
    clearAnswerFeedback();
    $("submitButton").disabled = false;
    $("passButton").disabled = false;
    $("answer").focus({ preventScroll: true });
    showView("play");
    updateHud();
    startQuestionTimer();
  }

  function recordDailyAnswer(score) {
    const stats = missionState.stats;
    stats.answers++;
    stats.bestScore = Math.max(stats.bestScore, score);
    stats.deepest = Math.max(stats.deepest, totalDepth);
    if (score >= 65) stats.rareAnswers++;
    saveMissionState();
    renderMissions();
  }

  function spawnDust(score) {
    const count = 14 + Math.round(score * .18);
    const centerY = sceneHeight * .62 + screenDrop;
    for (let i = 0; i < count; i++) {
      dustParticles.push({
        x: sceneWidth / 2 + (Math.random() - .5) * 54,
        y: centerY + (Math.random() - .5) * 42,
        vx: (Math.random() - .5) * 2.8,
        vy: -(.5 + Math.random() * 2.2),
        life: .65 + Math.random() * .55,
        size: 1 + Math.random() * 3,
        color: score >= 85 ? "#ffd26e" : "#dfc28b"
      });
    }
  }

  function submitAnswer(value, passed = false) {
    if (roundIndex >= activeRounds.length) return;
    const raw = value.trim();
    if (!raw && !passed) {
      $("answer").focus();
      return;
    }

    const result = passed ? { score: 0, matched: false } : scoreAnswer(raw, activeRounds[roundIndex]);
    if (!result) {
      const suggestion = suggestAnswer(raw, activeRounds[roundIndex]);
      if (suggestion) {
        pendingSuggestion = suggestion;
        $("answer").classList.remove("invalid");
        $("answerFeedbackText").textContent = `Did you mean “${suggestion.answer}”?`;
        $("answerSuggestionControls").classList.remove("hidden");
        $("answerFeedback").classList.remove("hidden");
        updateHud();
        $("confirmSuggestion").focus({ preventScroll: true });
        return;
      }
      clearAnswerFeedback();
      $("answer").classList.add("invalid");
      $("answerFeedbackText").textContent = "Not on this chart. Try another answer before time runs out.";
      $("answerFeedback").classList.remove("hidden");
      $("answer").value = "";
      $("answer").disabled = false;
      $("submitButton").disabled = false;
      $("passButton").disabled = false;
      updateHud();
      $("answer").focus();
      return;
    }

    clearQuestionTimer();
    $("answer").classList.remove("invalid");
    clearAnswerFeedback();
    $("answer").disabled = true;
    $("submitButton").disabled = true;
    $("passButton").disabled = true;
    const previousLevel = levelForDepth(totalDepth);
    lastResult = { answer: passed ? "PASSED" : raw, ...result, passed };
    const previousDepth = totalDepth;
    bestNicheScore = Math.max(bestNicheScore, result.score);
    if (!passed) totalDepth = Math.max(totalDepth, depthForAnswer(result.score, activeRounds[roundIndex]));
    const meters = totalDepth - previousDepth;
    if (!passed) recordDailyAnswer(result.score);

    $("resultAnswer").textContent = `“${lastResult.answer}”`;
    const reaction = rarityReaction(result.score);
    $("resultDetail").textContent = passed
      ? "PASS · NO DEPTH GAINED"
      : `RARITY ${result.score}/100 · ${reaction.rank} · ${meters ? `+${meters.toLocaleString()} M` : "NO NEW DEPTH"}`;
    $("resultTitle").textContent = passed ? "THE SAND KEEPS IT" : reaction.message;
    $("resultEyebrow").textContent = passed ? "NO ANSWER ENTERED" : "CATALOGUED ANSWER RARITY";

    const exampleLabel = document.createElement("b");
    exampleLabel.textContent = "OTHER EXAMPLES";
    const examples = activeRounds[roundIndex].examples.map((example, index) => {
      const span = document.createElement("span");
      span.textContent = `“${example}”`;
      if (index > 0) span.style.marginLeft = "8px";
      return span;
    });
    const otherAnswers = $("otherAnswers");
    otherAnswers.replaceChildren(exampleLabel, ...examples);
    roundIndex++;
    const currentLevel = levelForDepth(totalDepth);
    updateHud();
    if (!passed) spawnDust(result.score);
    shell.classList.add("descending");
    const toast = $("levelToast");
    toast.className = `level-toast rarity-${passed ? "common" : reaction.className}`;
    $("toastRarity").textContent = passed ? "NO ANSWER · SHORT DROP" : `RARITY ${result.score} / 100`;
    $("toastLevel").textContent = passed ? "PASS" : reaction.rank;
    $("toastName").textContent = passed ? "THE MUMMY SHUFFLES DOWN" : reaction.message;
    $("toastDepth").textContent = meters === 0
      ? "NO NEW DEPTH · YOUR BEST ANSWER HOLDS"
      : currentLevel > previousLevel
        ? `+${meters.toLocaleString()} M · LEVEL ${currentLevel + 1}: ${levels[currentLevel].name}`
        : `+${meters.toLocaleString()} M DESCENT`;
    void toast.offsetWidth;
    toast.classList.add("visible");
    window.setTimeout(() => {
      shell.classList.remove("descending");
      toast.classList.remove("visible");
      $("passButton").disabled = false;
      showView("result");
    }, 1400);
  }

  function timeoutTurn() {
    if (roundIndex >= activeRounds.length || views.play.classList.contains("hidden")) {
      clearQuestionTimer();
      return;
    }
    clearQuestionTimer();
    $("answer").disabled = true;
    $("submitButton").disabled = true;
    $("passButton").disabled = true;
    $("resultAnswer").textContent = "NO ANSWER";
    $("resultTitle").textContent = "STALLED";
    $("resultEyebrow").textContent = "TIME EXPIRED";
    $("resultDetail").textContent = "THE MUMMY DID NOT MOVE · NO SCORE OR DEPTH GAINED";
    $("otherAnswers").replaceChildren();
    roundIndex++;
    showView("result");
    updateHud();
  }

  function finishRun() {
    clearQuestionTimer();
    const reached = totalDepth >= activeMode.depthGoal;
    if (selectedMode === "expedition") missionState.stats.runs++;
    if (reached && selectedMode === "expedition") missionState.stats.tombs++;
    missionState.stats.deepest = Math.max(missionState.stats.deepest, totalDepth);
    saveMissionState();
    renderMissions();
    const endingTitle = reached
      ? selectedMode === "expedition" ? "THE PHARAOH'S TOMB" : `${activeMode.title} COMPLETE`
      : "THE DESCENT ENDS";
    $("endingTitle").textContent = endingTitle;
    $("endingCopy").textContent = reached
      ? `One of your answers was the rarest entry on its chart, carrying you all the way to ${totalDepth.toLocaleString()} m.`
      : `Your best single answer carried you ${totalDepth.toLocaleString()} m. Reach ${activeMode.depthGoal.toLocaleString()} m with a question's rarest chart entry to find the Pharaoh.`;
    $("pharaoh").classList.toggle("awakened", reached);
    $("chamberStatus").textContent = reached ? "SIGNAL FOUND" : "OUT OF RANGE";
    showView("ending");
    updateHud();
  }

  function startRun() {
    clearQuestionTimer();
    activeMode = gameModes[selectedMode];
    activeRounds = roundsForMode(selectedMode);
    shell.classList.add("playing");
    shell.classList.remove("descending");
    $("levelToast").classList.remove("visible");
    roundIndex = 0;
    totalDepth = 0;
    bestNicheScore = 0;
    screenDrop = 0;
    sceneDepth = 0;
    dustParticles = [];
    lastResult = null;
    updateHud();
    showQuestion();
  }

  function resizeScene() {
    const bounds = shell.getBoundingClientRect();
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    sceneWidth = bounds.width;
    sceneHeight = bounds.height;
    canvas.width = Math.round(sceneWidth * ratio);
    canvas.height = Math.round(sceneHeight * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const random = seededRandom(481516);
    stars = Array.from({ length: Math.floor(sceneWidth * sceneHeight / 4200) }, () => ({
      x: random() * sceneWidth,
      y: random() * sceneHeight,
      size: random() < .9 ? 1 : 2,
      alpha: .2 + random() * .65,
      phase: random() * Math.PI * 2
    }));
  }

  function drawScene(time = 0) {
    ctx.clearRect(0, 0, sceneWidth, sceneHeight);
    const delta = lastFrameTime ? Math.min(40, time - lastFrameTime) : 16;
    lastFrameTime = time;
    const descent = Math.min(1, totalDepth / activeMode.depthGoal);
    sceneDepth += (descent - sceneDepth) * (1 - Math.pow(.965, delta / 16));
    const deep = sceneDepth;
    for (const star of stars) {
      const twinkle = .7 + Math.sin(time * .0007 + star.phase) * .3;
      ctx.globalAlpha = star.alpha * twinkle * (1 - deep * .94);
      ctx.fillStyle = star.size > 1 ? "#f1d29a" : "#c49b63";
      ctx.fillRect(Math.round(star.x), Math.round(star.y), star.size, star.size);
    }
    ctx.globalAlpha = 1;

    const horizon = sceneHeight * (.78 - deep * .22);
    const dune = ctx.createLinearGradient(0, horizon - 45, 0, sceneHeight);
    dune.addColorStop(0, `rgba(123, 87, 47, ${.08 + deep * .04})`);
    dune.addColorStop(1, `rgba(111, 69, 34, ${.18 + deep * .14})`);
    ctx.fillStyle = dune;
    ctx.beginPath();
    ctx.moveTo(0, horizon);
    for (let x = 0; x <= sceneWidth + 40; x += 40) {
      ctx.lineTo(x, horizon + Math.sin(x * .007 + time * .0001) * 11 + Math.sin(x * .019) * 4);
    }
    ctx.lineTo(sceneWidth, sceneHeight);
    ctx.lineTo(0, sceneHeight);
    ctx.closePath();
    ctx.fill();

    const strataOffset = (sceneDepth * activeMode.depthGoal * .24) % 88;
    for (let i = -1; i < 10; i++) {
      const y = horizon + 16 + i * 88 - strataOffset;
      if (y < horizon || y > sceneHeight) continue;
      ctx.globalAlpha = .04 + deep * .07;
      ctx.fillStyle = (i + 1) % 2 ? "#c39a62" : "#7c6040";
      ctx.fillRect(0, y, sceneWidth, 2);
      for (let x = ((i * 73) % 100); x < sceneWidth; x += 131) {
        ctx.fillRect(x, y - 5, 12 + (Math.abs(i) % 3) * 7, 3);
      }
    }
    ctx.globalAlpha = 1;

    const currentLevel = levelForDepth(sceneDepth * activeMode.depthGoal);
    if (currentLevel === 0) {
      ctx.globalAlpha = .12 * (1 - deep);
      ctx.fillStyle = "#d1a262";
      ctx.beginPath();
      ctx.moveTo(sceneWidth * .66, horizon + 16);
      ctx.lineTo(sceneWidth * .75, horizon - 105);
      ctx.lineTo(sceneWidth * .84, horizon + 16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#e2bd78";
      ctx.fillRect(sceneWidth * .746, horizon - 72, sceneWidth * .009, 87);
      ctx.globalAlpha = 1;
    } else {
      const worldDepth = sceneDepth * activeMode.depthGoal;
      const wallWidth = sceneWidth * (.075 + deep * .12);
      const wallTop = horizon - 110;
      const wallShade = ctx.createLinearGradient(0, 0, wallWidth, 0);
      wallShade.addColorStop(0, "#17110df0");
      wallShade.addColorStop(.72, "#302216d9");
      wallShade.addColorStop(1, "#76533322");
      ctx.fillStyle = wallShade;
      ctx.fillRect(0, wallTop, wallWidth, sceneHeight - wallTop);
      ctx.save();
      ctx.translate(sceneWidth, 0);
      ctx.scale(-1, 1);
      ctx.fillStyle = wallShade;
      ctx.fillRect(0, wallTop, wallWidth, sceneHeight - wallTop);
      ctx.restore();

      const stoneOffset = (worldDepth * .18) % 52;
      ctx.globalAlpha = .38 + deep * .24;
      ctx.lineWidth = 1;
      for (let row = -1; row < Math.ceil(sceneHeight / 52) + 1; row++) {
        const y = wallTop + row * 52 - stoneOffset;
        if (y < wallTop || y > sceneHeight) continue;
        const stagger = row % 2 ? wallWidth * .43 : wallWidth * .14;
        for (const side of [0, sceneWidth - wallWidth]) {
          ctx.strokeStyle = "#bb95604d";
          ctx.strokeRect(side + 3, y, wallWidth - 6, 50);
          ctx.beginPath();
          ctx.moveTo(side + stagger, y);
          ctx.lineTo(side + stagger, y + 50);
          ctx.stroke();
        }
      }

      const glyphY = sceneHeight * .4 + (currentLevel % 2) * 45;
      ctx.globalAlpha = .35 + deep * .35;
      ctx.strokeStyle = "#d5ad72";
      ctx.lineWidth = 2;
      for (const side of [wallWidth * .55, sceneWidth - wallWidth * .55]) {
        ctx.strokeRect(side - 8, glyphY - 17, 16, 34);
        ctx.beginPath();
        ctx.moveTo(side, glyphY - 12);
        ctx.lineTo(side, glyphY + 12);
        ctx.moveTo(side - 5, glyphY);
        ctx.lineTo(side + 5, glyphY);
        ctx.stroke();
      }

      const levelLandmarks = levels.slice(1).map((level, index) => ({
        depth: level.depth,
        index: index + 1
      }));
      for (const landmark of levelLandmarks) {
        const archY = sceneHeight * .63 + (landmark.depth - worldDepth) * .2;
        if (archY < -sceneHeight * .4 || archY > sceneHeight * 1.2) continue;
        const archWidth = sceneWidth * .28;
        const archHeight = sceneHeight * .28;
        const archX = (sceneWidth - archWidth) / 2;
        ctx.globalAlpha = .2 + deep * .5;
        ctx.fillStyle = landmark.index >= 5 ? "#bd904b" : "#765735";
        ctx.fillRect(archX, archY, archWidth, 9);
        ctx.fillRect(archX, archY, 9, archHeight);
        ctx.fillRect(archX + archWidth - 9, archY, 9, archHeight);
        ctx.fillStyle = "#100c08";
        ctx.beginPath();
        ctx.moveTo(archX + 10, archY + archHeight);
        ctx.lineTo(archX + 10, archY + 49);
        ctx.quadraticCurveTo(sceneWidth / 2, archY - 8, archX + archWidth - 10, archY + 49);
        ctx.lineTo(archX + archWidth - 10, archY + archHeight);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (currentLevel >= 2) {
        const columnWidth = Math.max(13, sceneWidth * .018);
        for (const side of [wallWidth + sceneWidth * .075, sceneWidth - wallWidth - sceneWidth * .075]) {
          const firstColumnDepth = Math.floor(worldDepth / 900) * 900 + 450;
          const columnY = sceneHeight * .58 + (firstColumnDepth - worldDepth) * .2;
          if (columnY < -sceneHeight * .4 || columnY > sceneHeight * 1.1) continue;
          const columnHeight = sceneHeight * .46;
          ctx.globalAlpha = .5 + deep * .3;
          ctx.fillStyle = "#8c6b3f";
          ctx.fillRect(side - columnWidth / 2, columnY, columnWidth, columnHeight);
          ctx.fillStyle = "#c19a5e";
          ctx.fillRect(side - columnWidth, columnY, columnWidth * 2, 9);
          ctx.fillRect(side - columnWidth, columnY + columnHeight - 9, columnWidth * 2, 10);
          ctx.globalAlpha = .4;
          ctx.strokeStyle = "#e2c283";
          for (let mark = columnY + 22; mark < columnY + columnHeight - 12; mark += 25) {
            ctx.beginPath();
            ctx.moveTo(side - columnWidth / 2, mark);
            ctx.lineTo(side + columnWidth / 2, mark + 4);
            ctx.stroke();
          }
        }
        ctx.globalAlpha = 1;
      }
    }

    if (deep > .78) {
      const glow = ctx.createRadialGradient(sceneWidth / 2, sceneHeight * .68, 3, sceneWidth / 2, sceneHeight * .68, sceneWidth * .4);
      glow.addColorStop(0, `rgba(242, 184, 82, ${(deep - .78) * .85})`);
      glow.addColorStop(1, "rgba(242, 184, 82, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, sceneWidth, sceneHeight);
    }
    dustParticles = dustParticles.filter(particle => particle.life > 0);
    for (const particle of dustParticles) {
      particle.x += particle.vx * delta / 16;
      particle.y += particle.vy * delta / 16;
      particle.life -= delta / 900;
      ctx.globalAlpha = Math.max(0, particle.life) * .8;
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(drawScene);
  }

  document.querySelectorAll(".mode-card").forEach(card => {
    card.addEventListener("click", () => chooseMode(card.dataset.mode));
  });
  $("startButton").addEventListener("click", startRun);
  $("answerForm").addEventListener("submit", event => {
    event.preventDefault();
    submitAnswer($("answer").value);
  });
  $("answer").addEventListener("input", () => {
    $("answer").classList.remove("invalid");
    clearAnswerFeedback();
    updateHud();
  });
  $("confirmSuggestion").addEventListener("click", () => {
    if (!pendingSuggestion) return;
    $("answer").value = pendingSuggestion.answer;
    submitAnswer(pendingSuggestion.answer);
  });
  $("rejectSuggestion").addEventListener("click", () => {
    clearAnswerFeedback();
    $("answer").value = "";
    updateHud();
    $("answer").focus();
  });
  $("passButton").addEventListener("click", () => submitAnswer("", true));
  $("nextButton").addEventListener("click", showQuestion);
  $("restartButton").addEventListener("click", startRun);
  $("viewMissions").addEventListener("click", () => {
    $("missionToggle").setAttribute("aria-expanded", "true");
    $("dailyMissions").classList.remove("hidden");
  });
  $("missionToggle").addEventListener("click", () => {
    const open = $("missionToggle").getAttribute("aria-expanded") !== "true";
    $("missionToggle").setAttribute("aria-expanded", String(open));
    $("dailyMissions").classList.toggle("hidden", !open);
  });
  window.addEventListener("resize", () => {
    resizeScene();
    updateHud();
  });
  window.addEventListener("keydown", event => {
    if (event.key === "Escape" && $("missionToggle").getAttribute("aria-expanded") === "true") {
      $("missionToggle").setAttribute("aria-expanded", "false");
      $("dailyMissions").classList.add("hidden");
    }
  });

  missionState = readMissionState();
  refreshDailyMissions();
  chooseMode(selectedMode);
  resizeScene();
  updateHud();
  requestAnimationFrame(drawScene);
  window.setInterval(refreshDailyMissions, 60_000);
})();
