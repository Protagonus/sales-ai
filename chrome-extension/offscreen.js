let mediaRecorder = null;
let audioChunks   = [];
let recordingStream = null;
let audioContext    = null;

// Redireciona mensagens destinadas ao offscreen document
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.target !== 'offscreen') return false;

  if (message.type === 'START_RECORDING') {
    startRecording(message.streamId)
      .then(() => sendResponse({ success: true }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (message.type === 'STOP_AND_UPLOAD') {
    stopAndUpload(message)
      .then((result) => sendResponse(result))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  return false;
});

async function startRecording(streamId) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      mandatory: {
        chromeMediaSource: 'tab',
        chromeMediaSourceId: streamId,
      },
    },
    video: false,
  });

  recordingStream = stream;
  audioChunks     = [];

  // Passthrough: reproduz o áudio nos alto-falantes enquanto grava
  audioContext = new AudioContext();
  const source = audioContext.createMediaStreamSource(stream);
  source.connect(audioContext.destination);

  const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
    ? 'audio/webm;codecs=opus'
    : 'audio/webm';

  mediaRecorder = new MediaRecorder(stream, { mimeType });
  mediaRecorder.ondataavailable = (e) => {
    if (e.data.size > 0) audioChunks.push(e.data);
  };
  mediaRecorder.start(1000);
}

async function stopRecording() {
  return new Promise((resolve, reject) => {
    if (!mediaRecorder || mediaRecorder.state === 'inactive') {
      resolve(new Blob(audioChunks, { type: 'audio/webm' }));
      return;
    }

    mediaRecorder.onstop = () => {
      const blob = new Blob(audioChunks, { type: 'audio/webm' });
      audioChunks = [];
      if (recordingStream) {
        recordingStream.getTracks().forEach((t) => t.stop());
        recordingStream = null;
      }
      if (audioContext) {
        audioContext.close();
        audioContext = null;
      }
      resolve(blob);
    };

    mediaRecorder.onerror = (e) => reject(e.error);
    mediaRecorder.stop();
  });
}

async function stopAndUpload({ appUrl, authToken, callType, repName, workspaceId }) {
  const blob = await stopRecording();

  if (blob.size === 0) throw new Error('Gravação vazia — nenhum áudio capturado.');

  const formData = new FormData();
  formData.append('audio', blob, 'recording.webm');
  formData.append('callType', callType  || 'SDR');
  formData.append('repName',  repName   || 'Rep');
  formData.append('workspaceId', workspaceId || '');

  const res = await fetch(`${appUrl}/api/extension/analyze`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${authToken}` },
    body: formData,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`Falha no upload (${res.status}): ${text}`);
  }

  const data = await res.json();
  return { success: true, analysisId: data.analysisId };
}
