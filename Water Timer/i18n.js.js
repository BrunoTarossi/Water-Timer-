// i18n.js
const I18N_DATA = {
  en: {
    // Notifications
    notifEnable: "🔔 Click here to enable notifications",
    notifBlocked: "⚠️ Notifications blocked. Please allow them in browser settings.",
    drinkAlert: "💧 Time to drink water! Have a glass now! 🥤",
    goalReachedMsg: "🎉 Goal reached! Congratulations!",
    notifTitle: "💧 Time to drink water!",
    notifMessage: "Stay hydrated for a healthy life!",
    notifReminder: "Your reminder is here. Drink a glass of water now! 🥤",
    // UI Labels
    goalLabel: "goal",
    goalLabelPlural: "bottles",
    timerUnit: "min",
    timerUnitRunning: "s",
    // Tooltips
    addBtnTooltip: "Add water bottle",
    resetBtnTooltip: "Reset count",
    timerBtnTooltip: "Water reminder",
    timerBtnTooltipRunning: "Stop reminder",
    // Language selector
    langSelectorLabel: "🌐 Language"
  },
  pt_BR: {
    // Notifications
    notifEnable: "🔔 Clique aqui para ativar as notificações",
    notifBlocked: "⚠️ Notificações bloqueadas. Permita nas configurações do navegador.",
    drinkAlert: "💧 Hora de beber água! Beba um copo agora! 🥤",
    goalReachedMsg: "🎉 Meta atingida! Parabéns!",
    notifTitle: "💧 Hora de beber água!",
    notifMessage: "Mantenha-se hidratado para uma vida saudável!",
    notifReminder: "Seu lembrete chegou. Beba um copo de água agora! 🥤",
    // UI Labels
    goalLabel: "meta",
    goalLabelPlural: "garrafas",
    timerUnit: "min",
    timerUnitRunning: "s",
    // Tooltips
    addBtnTooltip: "Adicionar copo de água",
    resetBtnTooltip: "Reiniciar contagem",
    timerBtnTooltip: "Lembrete de água",
    timerBtnTooltipRunning: "Parar lembrete",
    // Language selector
    langSelectorLabel: "🌐 Idioma"
  }
};

let currentLang = 'en';

async function initI18n() {
  const { language } = await chrome.storage.local.get('language');
  currentLang = language || 'en';
}

function t(key) {
  return I18N_DATA[currentLang]?.[key] || I18N_DATA['pt_BR'][key] || key;
}

async function setLanguage(lang) {
  currentLang = lang;
  await chrome.storage.local.set({ language: lang });
  window.dispatchEvent(new CustomEvent('langChanged'));
}

// Expõe globalmente para popup.js e background.js
globalThis.I18N = { initI18n, t, setLanguage, getCurrentLang: () => currentLang };