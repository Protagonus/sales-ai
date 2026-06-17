const OFFSCREEN_URL = chrome.runtime.getURL('offscreen.html');

// ── Offscreen document management ─────────────────────────────────────────────

async function ensureOffscreen() {
  try {
    await chrome.offscreen.createDocument({
      url: OFFSCREEN_URL,
      reasons: [chrome.offscreen.Reason.USER_MEDIA],
      justification: 'Captura de áudio da aba para análise de call de vendas',
    });
  } catch (err) {
    // Ignora se já existir — "already" ou "single offscreen document"
    if (!err.message?.includes('already') && !err.message?.includes('single')) throw err;
  }
}

async function closeOffscreen() {
  try {
    await chrome.offscreen.closeDocument();
  } catch (_) {
    // Documento já fechado — ok
  }
}

// ── Message handler ────────────────────────────────────────────────────────────

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {

  // ── START_RECORDING ──────────────────────────────────────────────────────────
  if (message.type === 'START_RECORDING') {
    (async () => {
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

        // tabCapture.getMediaStreamId retorna Promise no Chrome 116+
        const streamId = await chrome.tabCapture.getMediaStreamId({ targetTabId: tab.id });

        await ensureOffscreen();

        const result = await chrome.runtime.sendMessage({
          target: 'offscreen',
          type: 'START_RECORDING',
          streamId,
        });

        if (!result?.success) throw new Error(result?.error || 'Falha ao iniciar gravação');

        await chrome.storage.local.set({
          recordingState:    'recording',
          recordingStartTime: Date.now(),
          recordingTabId:    tab.id,
        });

        sendResponse({ success: true });
      } catch (err) {
        await closeOffscreen();
        await chrome.storage.local.set({ recordingState: 'error', lastError: err.message });
        sendResponse({ success: false, error: err.message });
      }
    })();
    return true;
  }

  // ── STOP_AND_ANALYZE ─────────────────────────────────────────────────────────
  if (message.type === 'STOP_AND_ANALYZE') {
    (async () => {
      try {
        const state = await chrome.storage.local.get([
          'authToken', 'workspaceId', 'repName', 'appUrl', 'pendingCallType',
        ]);

        await chrome.storage.local.set({ recordingState: 'uploading' });

        const result = await chrome.runtime.sendMessage({
          target:      'offscreen',
          type:        'STOP_AND_UPLOAD',
          appUrl:      state.appUrl      || 'https://getrevai.com.br',
          authToken:   state.authToken,
          callType:    message.callType  || state.pendingCallType || 'SDR',
          repName:     message.repName   || state.repName || 'Rep',
          workspaceId: state.workspaceId || '',
        });

        if (!result?.success) throw new Error(result?.error || 'Falha no upload');

        const analysisId = result.analysisId;
        const appUrl     = state.appUrl || 'https://getrevai.com.br';

        await closeOffscreen();

        chrome.tabs.create({ url: `${appUrl}/analysis/${analysisId}` });

        // Reset para idle — a análise já está na aba, o popup pode ser reutilizado
        await chrome.storage.local.set({
          recordingState:    'idle',
          lastAnalysisId:    analysisId,
          recordingStartTime: null,
        });

        sendResponse({ success: true, analysisId });
      } catch (err) {
        await chrome.storage.local.set({ recordingState: 'error', lastError: err.message });
        sendResponse({ success: false, error: err.message });
      }
    })();
    return true;
  }

  // ── GET_STATE ────────────────────────────────────────────────────────────────
  if (message.type === 'GET_STATE') {
    chrome.storage.local.get(null, sendResponse);
    return true;
  }

  // ── MEET_STATE_CHANGED ───────────────────────────────────────────────────────
  if (message.type === 'MEET_STATE_CHANGED') {
    chrome.storage.local.set({ meetActive: message.active });
    return false;
  }

  // ── AUTH_COMPLETE (legado) ───────────────────────────────────────────────────
  if (message.type === 'AUTH_COMPLETE') {
    chrome.storage.local.set({ recordingState: 'idle' });
    return false;
  }

  return false;
});

