// background.js — Service Worker para alarmes e notificações

const ALARM_NAME = "agua-lembrete";

// Log de inicialização do Service Worker
console.log("[Background] Service Worker iniciado!");

// Escuta mensagens do popup
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.type === "START_TIMER") {
    startAlarm(msg.minutes);
    sendResponse({ ok: true });
  } else if (msg.type === "STOP_TIMER") {
    stopAlarm();
    sendResponse({ ok: true });
  } else if (msg.type === "REQUEST_PERMISSION") {
    requestNotificationPermission().then((granted) => sendResponse({ granted }));
    return true; // resposta assíncrona
  }
});

function startAlarm(minutes) {
  chrome.alarms.clear(ALARM_NAME, () => {
    chrome.alarms.create(ALARM_NAME, {
      delayInMinutes: minutes,
    });
  });
}

function stopAlarm() {
  chrome.alarms.clear(ALARM_NAME);
}

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_NAME) {
    console.log("[Background] Alarme disparado!");
    
    // Dispara notificação do sistema via chrome.notifications (funciona no Service Worker)
    fireNotification();

    // Salva flag para o popup exibir aviso visual
    chrome.storage.local.set({ timerFired: true, timerRunning: false, remainingSeconds: null });
    
    // Tenta enviar mensagem para o popup (se estiver aberto) disparar Web Notification
    try {
      chrome.runtime.sendMessage({ type: "TIMER_FIRED" });
    } catch (e) {
      // Popup pode não estar aberto, ignora erro
    }
  }
});

function fireNotification() {
  // Usar ícone PNG em vez de SVG (alguns sistemas não suportam SVG em notificações)
  const iconUrl = chrome.runtime.getURL("icons/icon128.png");
  
  console.log("[Background] Criando notificação com ícone:", iconUrl);
  
  // Detecta se é Firefox
  const isFirefox = typeof browser !== "undefined" && browser.runtime && browser.runtime.getBrowserInfo;
  
  // Opções base
  const notificationOptions = {
    type: "basic",
    iconUrl: iconUrl,
    title: "💧 Hora de beber água!",
    message: "Mantenha-se hidratado para uma vida saudável!",
  };
  
  // Firefox MV3 tem limitações diferentes
  if (isFirefox) {
    // Firefox: usar apenas opções básicas
    console.log("[Background] Detectado Firefox - usando opções simplificadas");
  } else {
    // Chrome/Edge: usar opções completas
    notificationOptions.priority = 2;
    notificationOptions.requireInteraction = true;
    notificationOptions.silent = false;
  }
  
  // Usa browser.notifications se disponível (Firefox), senão chrome.notifications
  const notificationsAPI = (typeof browser !== "undefined" && browser.notifications) 
    ? browser.notifications 
    : chrome.notifications;
  
  notificationsAPI.create("agua-alerta", notificationOptions).then((notificationId) => {
    console.log("[Background] Notificação criada com ID:", notificationId);
  }).catch((error) => {
    console.error("[Background] Erro ao criar notificação:", error);
    
    // Tentar novamente com opções mínimas
    const minimalOptions = {
      type: "basic",
      iconUrl: iconUrl,
      title: "💧 Hora de beber água!",
      message: "Mantenha-se hidratado!",
    };
    
    notificationsAPI.create("agua-alerta", minimalOptions).then((notificationId2) => {
      console.log("[Background] Notificação criada (opções mínimas):", notificationId2);
    }).catch((error2) => {
      console.error("[Background] Erro na segunda tentativa:", error2);
    });
  });
}

async function requestNotificationPermission() {
  // No MV3, o service worker não tem acesso à Notification API do browser
  // A permissão "notifications" no manifest já é suficiente para chrome.notifications
  return true;
}

// Ao iniciar, restaura estado do timer se estava rodando
chrome.runtime.onStartup.addListener(() => {
  chrome.storage.local.get(["timerRunning", "timerEndEpoch"], (data) => {
    if (data.timerRunning && data.timerEndEpoch) {
      const remaining = Math.floor((data.timerEndEpoch - Date.now()) / 1000);
      if (remaining > 0) {
        const minutes = remaining / 60;
        startAlarm(minutes);
      } else {
        chrome.storage.local.set({ timerRunning: false, remainingSeconds: null });
      }
    }
  });
});

// Clique na notificação abre o popup
const notificationsAPI = (typeof browser !== "undefined" && browser.notifications) 
  ? browser.notifications 
  : chrome.notifications;

notificationsAPI.onClicked.addListener((notifId) => {
  if (notifId === "agua-alerta") {
    // Firefox pode não suportar chrome.action.openPopup()
    try {
      if (chrome.action && chrome.action.openPopup) {
        chrome.action.openPopup();
      }
    } catch (e) {
      console.log("[Background] chrome.action.openPopup não disponível");
    }
    notificationsAPI.clear(notifId);
  }
});
