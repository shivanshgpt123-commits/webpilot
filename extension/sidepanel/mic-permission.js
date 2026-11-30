// Requests microphone permission in a regular extension tab so Chrome can display
// the native permission prompt for the chrome-extension:// origin.

const statusEl = document.getElementById('permStatus');
const helpEl = document.getElementById('permHelp');
const grantBtn = document.getElementById('grantBtn');
const chromeMicBtn = document.getElementById('chromeMicBtn');
const closeBtn = document.getElementById('closeBtn');

let requesting = false;

function setStatus(kind, text) {
  statusEl.dataset.kind = kind;
  statusEl.textContent = text;
}

async function getMicPermissionState() {
  try {
    if (!navigator.permissions?.query) return 'unknown';
    const res = await navigator.permissions.query({ name: 'microphone' });
    return res.state; // 'granted' | 'prompt' | 'denied'
  } catch {
    return 'unknown';
  }
}

async function closeSelfTab() {
  try {
    const tab = await chrome.tabs.getCurrent();
    if (tab?.id != null) {
      await chrome.tabs.remove(tab.id);
      return;
    }
  } catch {}
  window.close();
}

async function requestMicrophone() {
  if (requesting) return;
  if (!navigator.mediaDevices?.getUserMedia) {
    setStatus('error', 'Audio recording is not supported in this browser.');
    grantBtn.hidden = true;
    closeBtn.hidden = false;
    return;
  }

  requesting = true;
  grantBtn.disabled = true;
  helpEl.hidden = true;
  chromeMicBtn.hidden = true;
  setStatus('info', 'Waiting for microphone permission in the browser prompt…');

  let stream = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
    stream = null;

    setStatus('ok', 'Microphone access granted! Returning to WebPilot AI…');
    grantBtn.hidden = true;
    closeBtn.hidden = false;

    try {
      await chrome.runtime.sendMessage({ type: 'webpilot-mic-granted' });
    } catch {}

    setTimeout(closeSelfTab, 750);
  } catch (err) {
    stream?.getTracks().forEach((track) => track.stop());
    const state = await getMicPermissionState();
    const name = err?.name || '';

    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      setStatus('error', 'No microphone was found. Connect or enable a microphone and click Try again.');
      grantBtn.textContent = 'Try again';
    } else if (name === 'NotReadableError' || name === 'TrackStartError') {
      setStatus('warn', 'Microphone is busy or blocked by your system privacy settings. Close other apps using the mic and try again.');
      grantBtn.textContent = 'Try again';
    } else if (state === 'denied' || /denied|not allowed|dismissed/i.test(err?.message || '') || name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      setStatus('warn', state === 'denied'
        ? 'Microphone permission is currently blocked for this extension.'
        : 'Permission prompt was dismissed. Click "Allow Microphone" and choose Allow when Chrome asks.');
      helpEl.hidden = state !== 'denied';
      chromeMicBtn.hidden = state !== 'denied';
      grantBtn.textContent = state === 'denied' ? 'Try again' : 'Allow Microphone';
    } else {
      setStatus('error', `Could not access microphone: ${err?.message || 'Unknown error'}`);
      grantBtn.textContent = 'Try again';
    }
  } finally {
    requesting = false;
    grantBtn.disabled = false;
  }
}

grantBtn.addEventListener('click', requestMicrophone);
closeBtn.addEventListener('click', closeSelfTab);
chromeMicBtn.addEventListener('click', () => {
  chrome.tabs.create({ url: 'chrome://settings/content/microphone' }).catch(() => {});
});

// Trigger immediately when opened from the side panel.
requestMicrophone();
