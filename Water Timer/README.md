# 💧 Contador de Água — Extensão para Chrome e Firefox

Extensão que monitora sua ingestão diária de água com timer, alarmes e notificações nativas.

---

## 📦 Instalação

### Google Chrome / Edge / Brave

1. Abra `chrome://extensions/` na barra de endereços
2. Ative o **Modo do desenvolvedor** (canto superior direito)
3. Clique em **"Carregar sem compactação"**
4. Selecione a pasta `agua-extension/`
5. O ícone 💧 aparecerá na barra de ferramentas

### Mozilla Firefox

1. Abra `about:debugging` na barra de endereços
2. Clique em **"Este Firefox"**
3. Clique em **"Carregar extensão temporária..."**
4. Selecione o arquivo `manifest.json` dentro da pasta `agua-extension/`

> **Firefox permanente:** Empacote a pasta como `.zip` e envie para o [Firefox Add-on Hub](https://addons.mozilla.org/developers/) para distribuição assinada.

---

## 🚀 Funcionalidades

| Recurso | Descrição |
|---|---|
| **Contador de copos** | Clique no botão azul para registrar cada copo bebido |
| **Meta personalizável** | Ajuste o número-alvo de copos/garrafas |
| **Timer com alarme** | Configure minutos e ative o lembrete |
| **Notificação nativa** | Popup do sistema operacional quando o timer dispara |
| **Som de alarme** | Beep sintético audível ao finalizar o timer |
| **Alerta visual** | Banner verde animado no popup quando o tempo acaba |
| **Estado persistente** | Contagem e configurações salvas entre sessões |
| **Timer em background** | O alarme continua mesmo com o popup fechado |

---

## 🔔 Permissões solicitadas

- **alarms** — para disparar o lembrete em background
- **notifications** — para exibir notificações nativas do sistema
- **storage** — para salvar contagem, meta e estado do timer

---

## 🛠️ Estrutura de arquivos

```
agua-extension/
├── manifest.json        ← Configuração da extensão (MV3)
├── background.js        ← Service worker: alarmes + notificações
├── popup.html           ← Interface principal
├── popup.js             ← Lógica: contador, timer, som
├── assets/
│   ├── icon-agua.svg
│   ├── icon-meta-atingida.svg
│   ├── icon-reiniciar-novo.svg
│   └── icon-sino.svg
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```
