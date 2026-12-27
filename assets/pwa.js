/* Streets Billboard — PWA registration & install prompt */
(function () {
  'use strict';

  let deferredPrompt = null;
  let toastTimer = null;

  const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(navigator.userAgent);

  /* ---------- Service worker ---------- */
  if ('serviceWorker' in navigator && window.isSecureContext) {
    const manifestLink = document.querySelector('link[rel="manifest"]');
    const swUrl = manifestLink
      ? new URL('sw.js', manifestLink.href).href
      : new URL('sw.js', window.location.href).href;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register(swUrl).catch(() => {});
    });
  }

  /* ---------- Install UI ---------- */
  const installTriggers = Array.from(document.querySelectorAll('[data-install-app]'));

  function revealInstallButtons() {
    installTriggers.forEach((el) => { el.hidden = false; });
  }
  function hideInstallButtons() {
    installTriggers.forEach((el) => { el.hidden = true; });
  }
  function showToast(message) {
    let toast = document.getElementById('pwa-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'pwa-toast';
      toast.className = 'pwa-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), 6500);
  }

  async function installApp(event) {
    if (event) event.preventDefault();
    if (deferredPrompt) {
      try {
        deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        deferredPrompt = null;
        if (choice.outcome === 'accepted') {
          hideInstallButtons();
          showToast('Streets Billboard is installing. Look for it on your home screen or apps menu.');
        }
      } catch (err) {
        showToast('Use your browser menu to install Streets Billboard.');
      }
      return;
    }
    if (isIos) {
      showToast('On iPhone/iPad: tap Share, then "Add to Home Screen" to install Streets Billboard.');
    } else if (isAndroid) {
      showToast('Tap your browser menu (⋮) → "Install app" or "Add to Home screen".');
    } else {
      showToast('Click the Install icon in your browser address bar to install Streets Billboard.');
    }
  }

  installTriggers.forEach((el) => el.addEventListener('click', installApp));

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    revealInstallButtons();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    hideInstallButtons();
    showToast('Streets Billboard installed successfully.');
  });

  if (isIos) revealInstallButtons();
})();
