let timerInterval = null;

const views = {
  auth:       document.getElementById('view-auth'),
  idle:       document.getElementById('view-idle'),
  recording:  document.getElementById('view-recording'),
  processing: document.getElementById('view-processing'),
  error:      document.getElementById('view-error'),
};

function showView(name) {
  Object.values(views).forEach((v) => v.classList.add('hidden'));
  views[name]?.classList.remove('hidden');
}

// ── Timer ──────────────────────────────────────────────────────────────────────

function startTimer(startTime) {
  const el = document.getElementById('timer');
  if (timerInterval) clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    const m = String(Math.floor(elapsed / 60)).padStart(2, '0');
    const s = String(elapsed % 60).padStart(2, '0');
    el.textContent = `${m}:${s}`;
  }, 500);
}

function stopTimer() {
  if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
}

// ── Init ───────────────────────────────────────────────────────────────────────

async function init() {
  const state = await chrome.storage.local.get(null);

  if (!state.authToken) {
    showView('auth');
    return;
  }

  if (state.repName) {
    document.getElementById('user-name').textContent = state.repName;
  }

  if (state.meetActive) {
    document.getElementById('meet-indicator').classList.remove('hidden');
    document.getElementById('no-meet-indicator').classList.add('hidden');
  }

  if (state.recordingState === 'recording') {
    showView('recording');
    startTimer(state.recordingStartTime || Date.now());
  } else if (state.recordingState === 'uploading') {
    showView('processing');
    document.getElementById('processing-label').textContent = 'Enviando áudio...';
  } else if (state.recordingState === 'analyzing') {
    showView('processing');
    document.getElementById('processing-label').textContent = 'Analisando com IA...';
  } else if (state.recordingState === 'error') {
    showView('error');
    document.getElementById('error-msg').textContent = state.lastError || 'Erro desconhecido';
  } else {
    showView('idle');
  }
}

// ── Conectar conta ─────────────────────────────────────────────────────────────

document.getElementById('btn-connect')?.addEventListener('click', async () => {
  const { appUrl } = await chrome.storage.local.get(['appUrl']);
  // Usa www. diretamente para evitar o redirect getrevai.com.br → www.getrevai.com.br
  const base = appUrl || 'https://www.getrevai.com.br';
  chrome.tabs.create({ url: `${base}/extension-auth` });
});

// ── Iniciar gravação ───────────────────────────────────────────────────────────

document.getElementById('btn-start')?.addEventListener('click', async () => {
  const callType = document.getElementById('call-type').value;
  await chrome.storage.local.set({ pendingCallType: callType });

  chrome.runtime.sendMessage({ type: 'START_RECORDING' }, (res) => {
    if (res?.success) {
      showView('recording');
      startTimer(Date.now());
    } else {
      showView('error');
      document.getElementById('error-msg').textContent =
        res?.error || 'Falha ao iniciar gravação — verifique se a aba do Meet está ativa.';
    }
  });
});

// ── Parar e analisar ───────────────────────────────────────────────────────────

document.getElementById('btn-stop')?.addEventListener('click', async () => {
  stopTimer();
  showView('processing');
  document.getElementById('processing-label').textContent = 'Enviando áudio...';

  const { pendingCallType, repName } = await chrome.storage.local.get(['pendingCallType', 'repName']);

  chrome.runtime.sendMessage({
    type:     'STOP_AND_ANALYZE',
    callType: pendingCallType || 'SDR',
    repName:  repName || 'Rep',
  }, (res) => {
    if (!res?.success) {
      showView('error');
      document.getElementById('error-msg').textContent =
        res?.error || 'Falha ao analisar a call.';
    }
    // Sucesso: background já abriu a aba da análise
  });
});

// ── Retry ──────────────────────────────────────────────────────────────────────

document.getElementById('btn-retry')?.addEventListener('click', () => {
  chrome.storage.local.set({ recordingState: 'idle', lastError: null });
  showView('idle');
});

// ── Reset (visível na view idle, para casos de estado travado) ─────────────────

document.getElementById('btn-reset')?.addEventListener('click', () => {
  chrome.storage.local.set({ recordingState: 'idle', lastError: null, recordingStartTime: null });
  showView('idle');
});

// ── Storage change listener (atualiza processing label em tempo real) ──────────

chrome.storage.onChanged.addListener((changes) => {
  const state = changes.recordingState?.newValue;
  if (!state) return;
  if (state === 'analyzing') {
    document.getElementById('processing-label').textContent = 'Analisando com IA...';
  }
});

init();
