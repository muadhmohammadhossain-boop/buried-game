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

  const rareWords = new Set("ammit bunyip wolpertinger ahuizotl nuckelavee taweret wepwawet heqet shezmu jerboa addax dibatag lacerta fornax mensa tucana caelum ushabti faience shabti ptah sokar osiris mizzurna barkley sennaar pamir kremlin".split(" "));
  const commonWords = new Set("the a an and game animal creature god board video answer thing place person nice cool good famous popular common".split(" "));
  const depthGoal = 6400;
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
  let totalDepth = 0;
  let totalScore = 0;
  let lastResult = null;
  let sceneWidth = 0;
  let sceneHeight = 0;
  let sceneDepth = 0;
  let stars = [];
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
    $("missionDate").textContent = new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" }).toUpperCase();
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
    if (match) return { score: match[1], matched: true };

    const words = answer.split(" ").filter(Boolean);
    if (!words.length) return { score: 0, matched: false };
    const letters = answer.replace(/\s/g, "");
    const unusualLetters = (letters.match(/[jxqzvk]/g) || []).length;
    const rareCount = words.filter(word => rareWords.has(word)).length;
    const commonCount = words.filter(word => commonWords.has(word)).length;
    const specificLength = Math.min(24, Math.max(0, letters.length - 4) * 0.75);
    const specificity = Math.min(18, Math.max(0, words.length - 1) * 6);
    const rarity = Math.min(14, unusualLetters * 3 + rareCount * 8);
    const score = Math.round(Math.max(18, Math.min(84, 34 + specificLength + specificity + rarity - commonCount * 5)));
    return { score, matched: false };
  }

  function showView(name) {
    Object.entries(views).forEach(([key, element]) => element.classList.toggle("hidden", key !== name));
  }

  function levelForDepth(depth) {
    let index = 0;
    for (let i = 1; i < levels.length; i++) {
      if (depth >= levels[i].depth) index = i;
      else break;
    }
    return index;
  }

  function updateHud() {
    $("depth").textContent = `${totalDepth.toLocaleString()} M`;
    $("score").textContent = totalScore.toLocaleString();
    const showingResult = !views.result.classList.contains("hidden") && roundIndex > 0;
    const activeIndex = showingResult ? roundIndex - 1 : roundIndex;
    $("roundLabel").textContent = roundIndex >= rounds.length && !showingResult
      ? "DESCENT COMPLETE"
      : `${Math.min(showingResult ? roundIndex : roundIndex + 1, rounds.length)} OF ${rounds.length}`;
    $("progressDots").replaceChildren();
    for (let i = 0; i < rounds.length; i++) {
      const dot = document.createElement("i");
      if (i < activeIndex || (showingResult && i === activeIndex)) dot.className = "done";
      else if (!showingResult && i === activeIndex && roundIndex < rounds.length) dot.className = "current";
      $("progressDots").append(dot);
    }
    const depthPercent = Math.min(1, totalDepth / depthGoal);
    const levelIndex = levelForDepth(totalDepth);
    const level = levels[levelIndex];
    const nextLevel = levels[levelIndex + 1];
    const levelProgress = nextLevel
      ? (totalDepth - level.depth) / (nextLevel.depth - level.depth)
      : (totalDepth - level.depth) / (depthGoal - level.depth);
    $("levelNumber").textContent = `LEVEL ${levelIndex + 1} / ${levels.length}`;
    $("levelName").textContent = level.name;
    $("levelProgress").style.width = `${Math.max(0, Math.min(1, levelProgress)) * 100}%`;
    shell.style.setProperty("--explorer-depth", `${65 + depthPercent * 15}%`);
    shell.classList.toggle("deep", levelIndex >= 2);
    $("chamberStatus").textContent = depthPercent >= 1 ? "TOMB FOUND" : level.name;
  }

  function showQuestion() {
    if (roundIndex >= rounds.length) {
      finishRun();
      return;
    }
    const question = rounds[roundIndex];
    $("questionMeta").textContent = `QUESTION ${String(roundIndex + 1).padStart(2, "0")}  ·  UNEARTH SOMETHING OBSCURE`;
    $("question").textContent = question.prompt;
    $("answer").value = "";
    $("answer").disabled = false;
    $("submitButton").disabled = false;
    $("answer").focus({ preventScroll: true });
    updateHud();
    showView("play");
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

  function submitAnswer(value, passed = false) {
    if (roundIndex >= rounds.length) return;
    const raw = value.trim();
    if (!raw && !passed) {
      $("answer").focus();
      return;
    }

    $("answer").disabled = true;
    $("submitButton").disabled = true;
    $("passButton").disabled = true;
    const previousLevel = levelForDepth(totalDepth);
    const result = passed ? { score: 0, matched: false } : scoreAnswer(raw, rounds[roundIndex]);
    lastResult = { answer: passed ? "PASSED" : raw, ...result, passed };
    const meters = passed ? 180 : 300 + result.score * 8;
    totalDepth = Math.min(depthGoal, totalDepth + meters);
    totalScore += result.score;
    recordDailyAnswer(result.score);

    $("resultAnswer").textContent = `“${lastResult.answer}”`;
    $("resultDetail").textContent = passed
      ? `PASS  ·  +${meters} M  ·  A FRESH QUESTION AWAITS`
      : `RARITY ${result.score}/100  ·  +${meters.toLocaleString()} M`;
    $("resultTitle").textContent = passed ? "THE SAND KEEPS IT" :
      result.score >= 90 ? "A PHARAONIC FIND" :
      result.score >= 75 ? "ULTRA-NICHE" :
      result.score >= 55 ? "OFF THE BEATEN PATH" : "A WELL-KNOWN FIND";
    $("resultEyebrow").textContent = result.matched ? "CATALOGUED RARITY" : passed ? "NO ANSWER ENTERED" : "SPECIFICITY ESTIMATE";

    const exampleLabel = document.createElement("b");
    exampleLabel.textContent = "OTHER EXAMPLES";
    const examples = rounds[roundIndex].examples.map((example, index) => {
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
    shell.classList.add("descending");
    if (currentLevel > previousLevel) {
      $("toastLevel").textContent = `LEVEL ${currentLevel + 1}`;
      $("toastName").textContent = levels[currentLevel].name;
      $("levelToast").classList.remove("visible");
      void $("levelToast").offsetWidth;
      $("levelToast").classList.add("visible");
    }
    window.setTimeout(() => {
      shell.classList.remove("descending");
      $("levelToast").classList.remove("visible");
      $("passButton").disabled = false;
      showView("result");
    }, currentLevel > previousLevel ? 1200 : 950);
  }

  function finishRun() {
    const reached = totalDepth >= depthGoal;
    missionState.stats.runs++;
    if (reached) missionState.stats.tombs++;
    missionState.stats.deepest = Math.max(missionState.stats.deepest, totalDepth);
    saveMissionState();
    renderMissions();
    $("endingTitle").textContent = reached ? "THE PHARAOH'S TOMB" : "THE DESCENT ENDS";
    $("endingCopy").textContent = reached
      ? `Your answers carried you ${totalDepth.toLocaleString()} m below the dunes. The Pharaoh's chamber is yours.`
      : `You reached ${totalDepth.toLocaleString()} m with a rarity score of ${totalScore}. The tomb lies at ${depthGoal.toLocaleString()} m — rarer answers carry you farther.`;
    $("pharaoh").classList.toggle("awakened", reached);
    $("chamberStatus").textContent = reached ? "SIGNAL FOUND" : "OUT OF RANGE";
    updateHud();
    showView("ending");
  }

  function startRun() {
    shell.classList.add("playing");
    shell.classList.remove("descending");
    $("levelToast").classList.remove("visible");
    roundIndex = 0;
    totalDepth = 0;
    totalScore = 0;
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
    sceneDepth += (Math.min(1, totalDepth / depthGoal) - sceneDepth) * .035;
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

    const strataOffset = (sceneDepth * depthGoal * .24) % 88;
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

    const currentLevel = levelForDepth(sceneDepth * depthGoal);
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
      const worldDepth = sceneDepth * depthGoal;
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
    requestAnimationFrame(drawScene);
  }

  $("startButton").addEventListener("click", startRun);
  $("answerForm").addEventListener("submit", event => {
    event.preventDefault();
    submitAnswer($("answer").value);
  });
  $("passButton").addEventListener("click", () => submitAnswer("", true));
  $("nextButton").addEventListener("click", showQuestion);
  $("restartButton").addEventListener("click", startRun);
  $("missionToggle").addEventListener("click", () => {
    const open = $("missionToggle").getAttribute("aria-expanded") !== "true";
    $("missionToggle").setAttribute("aria-expanded", String(open));
    $("dailyMissions").classList.toggle("hidden", !open);
  });
  window.addEventListener("resize", resizeScene);
  window.addEventListener("keydown", event => {
    if (event.key === "Escape" && $("missionToggle").getAttribute("aria-expanded") === "true") {
      $("missionToggle").setAttribute("aria-expanded", "false");
      $("dailyMissions").classList.add("hidden");
    }
  });

  missionState = readMissionState();
  refreshDailyMissions();
  resizeScene();
  updateHud();
  requestAnimationFrame(drawScene);
  window.setInterval(refreshDailyMissions, 60_000);
})();
