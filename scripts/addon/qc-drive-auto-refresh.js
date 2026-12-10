/**
 * Quiz Craft Addon: Tự động gia hạn Google Drive Token ngầm (Silent Auto-Refresh)
 * File: scripts/addon/qc-drive-auto-refresh.js
 */
(function (global) {
  'use strict';

  const STATE_KEY = 'qc-gdrive-state-v1';
  const DRIVE_SCOPE = 'https://' + 'www.googleapis' + '.com/auth/drive.file';
  let refreshInFlight = null;

  function readState() {
    try {
      return JSON.parse(localStorage.getItem(STATE_KEY) || '{}') || {};
    } catch (e) {
      return {};
    }
  }

  function writeState(patch) {
    try {
      const next = { ...readState(), ...patch };
      localStorage.setItem(STATE_KEY, JSON.stringify(next));
      return next;
    } catch (e) {
      return patch;
    }
  }

  function getClientId() {
    return (
      (global.QUIZ_CRAFT_CONFIG && (global.QUIZ_CRAFT_CONFIG.googleClientId || global.QUIZ_CRAFT_CONFIG.oauthClientId)) ||
      (typeof GOOGLE_CLIENT_ID !== 'undefined' ? GOOGLE_CLIENT_ID : '') ||
      ''
    );
  }

  function silentRefreshDriveToken(force = false) {
    const st = readState();
    if (!st.connected && !st.email && !st.token) return Promise.resolve('');

    const now = Date.now();
    if (!force && st.token && st.tokenExp && now < Number(st.tokenExp) - 5 * 60 * 1000) {
      return Promise.resolve(st.token);
    }

    if (refreshInFlight) return refreshInFlight;

    refreshInFlight = new Promise((resolve) => {
      const clientId = getClientId();
      if (!clientId || !global.google || !global.google.accounts || !global.google.accounts.oauth2) {
        refreshInFlight = null;
        return resolve('');
      }

      let done = false;
      const finish = (tok) => {
        if (done) return;
        done = true;
        refreshInFlight = null;
        resolve(tok || '');
      };

      const timeoutId = setTimeout(() => finish(''), 8000);

      try {
        const tc = global.google.accounts.oauth2.initTokenClient({
          client_id: clientId,
          scope: DRIVE_SCOPE,
          hint: st.email || undefined,
          callback: (resp) => {
            clearTimeout(timeoutId);
            if (resp && resp.access_token) {
              const expiresInSec = Number(resp.expires_in) || 3500;
              const newExp = Date.now() + expiresInSec * 1000;
              writeState({
                token: resp.access_token,
                tokenExp: newExp,
                connected: true
              });
              global.__qcPublicDriveToken = resp.access_token;
              global.__qcGoogleDriveToken = resp.access_token;
              try { sessionStorage.setItem('qc_public_drive_token', resp.access_token); } catch (e) {}
              if (typeof global.__qcUpdateDriveUi === 'function') global.__qcUpdateDriveUi();
              finish(resp.access_token);
            } else {
              finish('');
            }
          }
        });
        tc.requestAccessToken({ prompt: '' });
      } catch (e) {
        clearTimeout(timeoutId);
        finish('');
      }
    });

    return refreshInFlight;
  }

  const origFetch = global.fetch.bind(global);
  global.fetch = async function (input, init) {
    const urlStr = typeof input === 'string' ? input : (input && input.url) || '';
    const isDriveApi = urlStr.includes('googleapis' + '.com/drive/') || urlStr.includes('googleapis' + '.com/upload/drive/');

    if (isDriveApi && init && init.headers) {
      const st = readState();
      if (st.connected && (!st.token || !st.tokenExp || Date.now() >= Number(st.tokenExp) - 60000)) {
        const fresh = await silentRefreshDriveToken(false);
        if (fresh) {
          init = { ...init, headers: { ...init.headers, Authorization: 'Bearer ' + fresh } };
        }
      }
    }

    const res = await origFetch(input, init);
    if (isDriveApi && res.status === 401 && init && init.headers && !init._qcRetried) {
      const newTok = await silentRefreshDriveToken(true);
      if (newTok) {
        const retryInit = {
          ...init,
          _qcRetried: true,
          headers: { ...init.headers, Authorization: 'Bearer ' + newTok }
        };
        return origFetch(input, retryInit);
      }
    }
    return res;
  };

  setInterval(() => {
    if (document.visibilityState === 'visible') silentRefreshDriveToken(false);
  }, 60 * 1000);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') silentRefreshDriveToken(false);
  });

  let bootTries = 0;
  const bootTimer = setInterval(() => {
    bootTries++;
    if (global.google && global.google.accounts && global.google.accounts.oauth2) {
      clearInterval(bootTimer);
      silentRefreshDriveToken(false);
    } else if (bootTries > 40) {
      clearInterval(bootTimer);
    }
  }, 300);

  global.__qcSilentRefreshDriveToken = silentRefreshDriveToken;
})(window);
