// Instalação como app (PWA) e aviso de versão nova.
// - Chrome/Edge/Android: guarda o evento `beforeinstallprompt` e mostra um botão "Instalar".
// - iPhone/iPad: não há instalação automática; mostra instruções (Partilhar → Adicionar ao ecrã principal).
// - Atualizações: o service worker novo fica à espera até a pessoa tocar em "Atualizar".

const DISMISS_KEY = 'kmg.installDismissed';
let deferred = null;
const listeners = new Set();
const notify = () => listeners.forEach(fn => { try { fn(); } catch (e) { console.warn(e); } });
export const onInstallChange = fn => { listeners.add(fn); return () => listeners.delete(fn); };

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); // nós mostramos o botão no sítio certo
  deferred = e;
  notify();
});
window.addEventListener('appinstalled', () => { deferred = null; notify(); });

export function isStandalone() {
  return window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
}
export function isIOS() {
  const ua = navigator.userAgent || '';
  return /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}
export const canPrompt = () => !!deferred;

// Estado para a interface: 'installed' | 'prompt' | 'ios' | 'manual'
export function installState() {
  if (isStandalone()) return 'installed';
  if (deferred) return 'prompt';
  if (isIOS()) return 'ios';
  return 'manual';
}

export async function promptInstall() {
  if (!deferred) return 'unavailable';
  const e = deferred;
  deferred = null;
  e.prompt();
  const choice = await e.userChoice.catch(() => ({ outcome: 'dismissed' }));
  notify();
  return choice.outcome; // 'accepted' | 'dismissed'
}

export function bannerDismissed() { try { return !!localStorage.getItem(DISMISS_KEY); } catch { return true; } }
export function dismissBanner() { try { localStorage.setItem(DISMISS_KEY, new Date().toISOString()); } catch {} notify(); }

// ---------- Service worker e atualizações ----------
let waitingWorker = null;
const updateListeners = new Set();
export const onUpdateReady = fn => { updateListeners.add(fn); if (waitingWorker) fn(); };
function setWaiting(w) { waitingWorker = w; updateListeners.forEach(fn => fn()); }

export async function registerSW() {
  if (!('serviceWorker' in navigator)) return null;
  if (location.protocol !== 'https:' && location.hostname !== 'localhost') return null;
  let reg;
  try { reg = await navigator.serviceWorker.register('sw.js'); } catch (e) { console.info('Service worker indisponível', e); return null; }
  // Só há "versão nova" se já havia um service worker a controlar a página.
  const hadController = !!navigator.serviceWorker.controller;
  if (reg.waiting && hadController) setWaiting(reg.waiting);
  reg.addEventListener('updatefound', () => {
    const w = reg.installing;
    if (!w) return;
    w.addEventListener('statechange', () => {
      if (w.state === 'installed' && navigator.serviceWorker.controller) setWaiting(w);
    });
  });
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading || !hadController) return;
    reloading = true;
    location.reload();
  });
  // Procura versões novas quando a app volta ao ecrã (útil quando fica aberta dias).
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  return reg;
}
export function applyUpdate() {
  if (waitingWorker) waitingWorker.postMessage({ type: 'SKIP_WAITING' });
  else location.reload();
}
