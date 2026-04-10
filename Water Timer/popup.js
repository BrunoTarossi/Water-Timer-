// popup.js — lógica principal do popup

// ── Referências DOM ──────────────────────────────────────────
const addBtn        = document.getElementById("add-btn");
const btnIcon       = document.getElementById("btn-icon");
const counterEl     = document.getElementById("counter");
const goalInput     = document.getElementById("goal-input");
const resetBtn      = document.getElementById("reset-btn");
const timerBtn      = document.getElementById("timer-btn");
const timerInput    = document.getElementById("timer-input");
const timerCountdown= document.getElementById("timer-countdown");
const timerUnit     = document.getElementById("timer-unit");
const progressBar   = document.getElementById("progress-bar");
const goalMsg       = document.getElementById("goal-msg");
const notifBanner   = document.getElementById("notif-banner");
const timerAlert    = document.getElementById("timer-alert");
const langSelectorBtn = document.getElementById("lang-selector-btn");
const langDropdown  = document.getElementById("lang-dropdown");
const currentLangCode = document.getElementById("current-lang-code");
const langOptions   = document.querySelectorAll('.lang-option');

// ── Estado local ────────────────────────────────────────────
let count            = 0;
let goal             = 10;
let timerMinutes     = 10;
let isRunning        = false;
let remainingSeconds = null;
let tickInterval     = null;
let rippleId         = 0;

// ── Traduções ────────────────────────────────────────────────
function updateAllTranslations() {
  // Banner de notificação
  if (typeof Notification !== "undefined" && Notification.permission === "denied") {
    notifBanner.textContent = I18N.t('notifBlocked');
  } else if (typeof Notification !== "undefined" && Notification.permission === "default") {
    notifBanner.textContent = I18N.t('notifEnable');
  }

  // Alerta do timer
  if (timerAlert.style.display !== 'none') {
    timerAlert.textContent = I18N.t('drinkAlert');
  }

  // Labels
  const goalLabelEl = document.querySelector('.goal-chip span:first-child');
  if (goalLabelEl) goalLabelEl.textContent = I18N.t('goalLabel');

  const goalPluralEl = document.querySelector('.goal-chip span:last-child');
  if (goalPluralEl) goalPluralEl.textContent = I18N.t('goalLabelPlural');

  // Meta atingida
  if (goalMsg) goalMsg.textContent = I18N.t('goalReachedMsg');

  // Tooltips
  addBtn.title = I18N.t('addBtnTooltip');
  resetBtn.title = I18N.t('resetBtnTooltip');
  timerBtn.title = isRunning ? I18N.t('timerBtnTooltipRunning') : I18N.t('timerBtnTooltip');

  // Unidade do timer
  if (!isRunning) {
    timerUnit.textContent = I18N.t('timerUnit');
  } else {
    timerUnit.textContent = I18N.t('timerUnitRunning');
  }

  // Language selector
  const langCode = I18N.getCurrentLang();
  currentLangCode.textContent = langCode === 'pt_BR' ? 'PT' : 'EN';

  // Atualiza seleção no dropdown
  langOptions.forEach(opt => {
    if (opt.dataset.lang === langCode) {
      opt.classList.add('active');
    } else {
      opt.classList.remove('active');
    }
  });
}

// ── Language Selector ───────────────────────────────────────
function initLanguageSelector() {
  // Toggle dropdown
  langSelectorBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    langSelectorBtn.classList.toggle('open');
    langDropdown.classList.toggle('open');
  });

  // Selecionar idioma
  langOptions.forEach(option => {
    option.addEventListener('click', async (e) => {
      e.stopPropagation();
      const lang = option.dataset.lang;
      await I18N.setLanguage(lang);
      updateAllTranslations();
      langSelectorBtn.classList.remove('open');
      langDropdown.classList.remove('open');
      render();
    });
  });

  // Fechar ao clicar fora
  document.addEventListener('click', () => {
    langSelectorBtn.classList.remove('open');
    langDropdown.classList.remove('open');
  });
}

// ── Persistência (chrome.storage.local) ─────────────────────
function saveState() {
  chrome.storage.local.set({
    count,
    goal,
    timerMinutes,
    timerRunning: isRunning,
    remainingSeconds,
    timerEndEpoch: isRunning ? Date.now() + (remainingSeconds ?? 0) * 1000 : null,
  });
}

function loadState() {
  chrome.storage.local.get(
    ["count","goal","timerMinutes","timerRunning","remainingSeconds","timerEndEpoch","timerFired"],
    (data) => {
      count        = data.count        ?? 0;
      goal         = data.goal         ?? 10;
      timerMinutes = data.timerMinutes ?? 10;

      goalInput.value  = goal;
      timerInput.value = timerMinutes;

      // Verifica se o timer disparou enquanto o popup estava fechado
      if (data.timerFired) {
        showTimerAlert();
        chrome.storage.local.remove("timerFired");
        isRunning        = false;
        remainingSeconds = null;
      } else if (data.timerRunning && data.timerEndEpoch) {
        const rem = Math.floor((data.timerEndEpoch - Date.now()) / 1000);
        if (rem > 0) {
          isRunning        = true;
          remainingSeconds = rem;
          startTickInterval();
        } else {
          isRunning        = false;
          remainingSeconds = null;
        }
      }

      updateAllTranslations();
      render();
    }
  );
}

// ── Notificações ─────────────────────────────────────────────
async function checkNotificationPermission() {
  // Verifica se a permissão de notificações foi concedida via chrome.permissions
  try {
    const hasPermission = await chrome.permissions.contains({ permissions: ["notifications"] });
    if (hasPermission) {
      notifBanner.style.display = "none";
      return;
    }
  } catch (e) {
    // Fallback para Notification API
  }

  // Fallback: verifica via Notification.permission
  if (typeof Notification !== "undefined") {
    if (Notification.permission === "denied") {
      notifBanner.textContent = I18N.t('notifBlocked');
      notifBanner.style.display = "block";
      return;
    }
    if (Notification.permission === "default") {
      notifBanner.textContent = I18N.t('notifEnable');
      notifBanner.style.display = "block";
      return;
    }
    if (Notification.permission === "granted") {
      notifBanner.style.display = "none";
      return;
    }
  }

  // Se chegou aqui, a permissão não foi concedida
  notifBanner.textContent = I18N.t('notifEnable');
  notifBanner.style.display = "block";
}

notifBanner.addEventListener("click", async () => {
  // Em extensões Chrome MV3, usamos chrome.permissions.request para notificações
  try {
    const granted = await chrome.permissions.request({ permissions: ["notifications"] });
    if (granted) {
      notifBanner.style.display = "none";
    } else {
      notifBanner.textContent = I18N.t('notifBlocked');
    }
  } catch (e) {
    // Fallback: tenta usar Notification API se disponível
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      const perm = await Notification.requestPermission();
      if (perm === "granted") {
        notifBanner.style.display = "none";
      } else {
        notifBanner.textContent = I18N.t('notifBlocked');
      }
    } else {
      notifBanner.style.display = "none";
    }
  }
});

// ── Timer Alert ──────────────────────────────────────────────
function showTimerAlert() {
  timerAlert.textContent = I18N.t('drinkAlert');
  timerAlert.style.display = "block";
  playAlarmSound();
  setTimeout(() => { timerAlert.style.display = "none"; }, 8000);
}

// ── Som de alarme ─────────────────────────────────────────────
function playAlarmSound() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const play = (freq, startTime, duration) => {
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = freq;
      osc.type = "sine";
      gain.gain.setValueAtTime(0.4, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
      osc.start(startTime);
      osc.stop(startTime + duration);
    };
    const t = ctx.currentTime;
    play(523, t,       0.18);
    play(659, t + 0.2, 0.18);
    play(784, t + 0.4, 0.28);
    play(1047, t + 0.7, 0.35);
  } catch (e) {
    // Fallback silencioso
  }
}

// ── Renderização ─────────────────────────────────────────────
function render() {
  const goalReached = count >= goal;
  const pct         = Math.min((count / goal) * 100, 100);

  counterEl.textContent = count;

  // Ícone e cor do botão principal
  if (goalReached) {
    btnIcon.src         = "assets/icon-meta-atingida.svg";
    btnIcon.style.width = "70px";
    btnIcon.style.height= "70px";
    addBtn.style.background  = "#4caf50";
    addBtn.style.boxShadow   = "0 6px 14px rgba(76,175,80,0.5)";
    addBtn.disabled          = true;
    goalMsg.style.display    = "block";
  } else {
    btnIcon.src         = "assets/icon-agua.svg";
    btnIcon.style.width = "80px";
    btnIcon.style.height= "80px";
    addBtn.style.background  = "#2196f3";
    addBtn.style.boxShadow   = "0 6px 14px rgba(33,150,243,0.5)";
    addBtn.disabled          = false;
    goalMsg.style.display    = "none";
  }

  // Progress bar
  progressBar.style.width = `${pct}%`;
  progressBar.style.background = goalReached
    ? "linear-gradient(90deg,#4caf50,#81c784)"
    : "linear-gradient(90deg,#2196f3,#4fc3f7)";

  // Timer button
  if (isRunning) {
    timerBtn.classList.add("running");
    timerInput.style.display    = "none";
    timerCountdown.style.display= "inline";
    timerUnit.textContent       = I18N.t('timerUnitRunning');
    timerCountdown.textContent  = formatTime(remainingSeconds ?? 0);
    timerBtn.title = I18N.t('timerBtnTooltipRunning');
  } else {
    timerBtn.classList.remove("running");
    timerInput.style.display    = "inline";
    timerCountdown.style.display= "none";
    timerUnit.textContent       = I18N.t('timerUnit');
    timerBtn.title = I18N.t('timerBtnTooltip');
  }

  // Atualiza traduções dinâmicas
  const goalLabelEl = document.querySelector('.goal-chip span:first-child');
  if (goalLabelEl) goalLabelEl.textContent = I18N.t('goalLabel');
  const goalPluralEl = document.querySelector('.goal-chip span:last-child');
  if (goalPluralEl) goalPluralEl.textContent = I18N.t('goalLabelPlural');
  goalMsg.textContent = I18N.t('goalReachedMsg');
}

function formatTime(secs) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`;
}

// ── Ripple Effect ─────────────────────────────────────────────
function spawnRipple(e) {
  const rect = addBtn.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height) * 1.4;
  const x    = e.clientX - rect.left - size / 2;
  const y    = e.clientY - rect.top  - size / 2;

  const span = document.createElement("span");
  span.className = "ripple";
  span.style.cssText = `
    width:${size}px; height:${size}px;
    left:${x}px; top:${y}px;
  `;
  addBtn.appendChild(span);
  setTimeout(() => span.remove(), 520);
}

// ── Bump animation ────────────────────────────────────────────
function bumpCounter() {
  counterEl.classList.remove("bump");
  void counterEl.offsetWidth;
  counterEl.classList.add("bump");
}

// ── Event Listeners ──────────────────────────────────────────
addBtn.addEventListener("click", (e) => {
  if (count >= goal) return;
  count++;
  bumpCounter();
  spawnRipple(e);
  render();
  saveState();
});

goalInput.addEventListener("change", () => {
  let val = parseInt(goalInput.value);
  if (isNaN(val) || val < 1) val = 1;
  if (val > 999) val = 999;
  goalInput.value = val;
  goal = val;
  render();
  saveState();
});
goalInput.addEventListener("input", () => {
  // Impede digitação de valores acima do limite em tempo real
  let val = parseInt(goalInput.value);
  if (!isNaN(val) && val > 999) {
    goalInput.value = 999;
  }
});
goalInput.addEventListener("focus", () => goalInput.select());
goalInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") goalInput.blur();
});

resetBtn.addEventListener("click", () => {
  count = 0;
  render();
  saveState();
});

timerInput.addEventListener("change", () => {
  let val = parseInt(timerInput.value);
  if (isNaN(val) || val < 1) val = 1;
  if (val > 60) val = 60;
  timerInput.value = val;
  timerMinutes = val;
  saveState();
});
timerInput.addEventListener("input", () => {
  // Impede digitação de valores acima do limite em tempo real
  let val = parseInt(timerInput.value);
  if (!isNaN(val) && val > 60) {
    timerInput.value = 60;
  }
});
timerInput.addEventListener("click", (e) => e.stopPropagation());
timerInput.addEventListener("focus",  () => timerInput.select());
timerInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") timerInput.blur();
  e.stopPropagation();
});

timerBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  if (isRunning) {
    stopTimer();
  } else {
    startTimer();
  }
});

// ── Timer logic ───────────────────────────────────────────────
function startTimer() {
  const totalSecs = timerMinutes * 60;
  isRunning        = true;
  remainingSeconds = totalSecs;
  timerAlert.style.display = "none";

  chrome.runtime.sendMessage({ type: "START_TIMER", minutes: timerMinutes });

  startTickInterval();
  render();
  saveState();
}

function stopTimer() {
  isRunning        = false;
  remainingSeconds = null;
  clearTickInterval();
  chrome.runtime.sendMessage({ type: "STOP_TIMER" });
  render();
  saveState();
}

function startTickInterval() {
  clearTickInterval();
  tickInterval = setInterval(() => {
    if (remainingSeconds === null || remainingSeconds <= 0) {
      handleTimerEnd();
      return;
    }
    remainingSeconds--;
    render();
    if (remainingSeconds % 5 === 0) saveState();

    if (remainingSeconds <= 0) handleTimerEnd();
  }, 1000);
}

function clearTickInterval() {
  if (tickInterval) { clearInterval(tickInterval); tickInterval = null; }
}

function handleTimerEnd() {
  clearTickInterval();
  isRunning        = false;
  remainingSeconds = null;
  render();
  saveState();
  showTimerAlert();

  playAlarmSound();

  if (typeof Notification !== "undefined" && Notification.permission === "granted") {
    new Notification(I18N.t('notifTitle'), {
      body: I18N.t('notifReminder'),
      icon: "assets/icon-sino.svg",
      silent: false,
    });
  }
}

// ── Init ──────────────────────────────────────────────────────
(async () => {
  await I18N.initI18n();
  initLanguageSelector();
  await checkNotificationPermission();
  loadState();
})();
