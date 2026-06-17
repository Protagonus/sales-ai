// ── Detecta estado da call no Google Meet ─────────────────────────────────────
const isMeetingActive = () => {
  const path = window.location.pathname;
  return (
    path.length > 5 &&
    !path.includes('/new') &&
    !path.includes('/landing') &&
    !path.startsWith('/_')
  );
};

const notifyState = () => {
  try {
    chrome.runtime.sendMessage({
      type:   'MEET_STATE_CHANGED',
      active: isMeetingActive(),
      url:    window.location.href,
      title:  document.title,
    });
  } catch (_) {}
};

let lastPath = window.location.pathname;
setInterval(() => {
  if (window.location.pathname !== lastPath) {
    lastPath = window.location.pathname;
    notifyState();
  }
}, 1000);

notifyState();

// ── Auth na página /extension-auth ────────────────────────────────────────────
// Content script roda no contexto da página (mesma origem, tem cookies de sessão).
// Faz o fetch diretamente — sem postMessage da página, sem CORS.
if (window.location.href.includes('/extension-auth')) {
  const postToPage = (payload) => {
    try { window.postMessage(payload, '*'); } catch (_) {}
  };

  fetch('/api/extension/token')
    .then(async (res) => {
      if (!res.ok) {
        postToPage({ type: 'SALES_AI_AUTH_RESULT', success: false });
        return;
      }
      const data = await res.json();
      chrome.storage.local.set(
        {
          authToken:      data.token,
          workspaceId:    data.workspaceId || '',
          repName:        data.repName     || '',
          userId:         data.userId      || '',
          appUrl:         window.location.origin,
          recordingState: 'idle',
        },
        () => {
          postToPage({ type: 'SALES_AI_AUTH_RESULT', success: true });
          setTimeout(() => postToPage({ type: 'SALES_AI_AUTH_RESULT', success: true }), 1000);
        }
      );
    })
    .catch(() => postToPage({ type: 'SALES_AI_AUTH_RESULT', success: false }));
}
