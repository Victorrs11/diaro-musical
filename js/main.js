/**
 * Sonora FM - Script Global (ID 14, ID 18, ID 24)
 * Gerencia autenticação Spotify PKCE, perfil ativo na sidebar e alertas globais.
 */

import { SonoraSpotify } from './service/spotify.service.js';
import { carregarPerfilLocal, limparPerfilLocal } from './service/storage.service.js';

export function showGlobalAlert(message, type = 'info', targetId = null) {
  const target =
    (targetId && document.getElementById(targetId)) ||
    document.getElementById('spotifyAuthAlert') ||
    document.getElementById('spotifyFeedbackArea') ||
    ensureGlobalNoticeBox();

  if (!target) return;

  target.textContent = '';
  const alertDiv = document.createElement('div');
  alertDiv.className = `alert alert-${type} alert-dismissible fade show font-mono small mb-3`;
  alertDiv.setAttribute('role', 'alert');

  const msgSpan = document.createElement('span');
  msgSpan.textContent = message;

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'btn-close';
  closeBtn.setAttribute('data-bs-dismiss', 'alert');
  closeBtn.setAttribute('aria-label', 'Fechar');

  alertDiv.appendChild(msgSpan);
  alertDiv.appendChild(closeBtn);
  target.appendChild(alertDiv);
}

function ensureGlobalNoticeBox() {
  let box = document.getElementById('sonoraGlobalNotice');
  if (!box) {
    const main = document.querySelector('main .container-fluid') || document.querySelector('main');
    if (!main) return null;
    box = document.createElement('div');
    box.id = 'sonoraGlobalNotice';
    main.prepend(box);
  }
  return box;
}

export function pickBestCover(images) {
  if (!Array.isArray(images) || images.length === 0) {
    return 'assets/img/album-neon-horizons-400w.webp';
  }
  return (images[1] && images[1].url) || images[0].url;
}

function initTooltips() {
  const list = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
  if (window.bootstrap && bootstrap.Tooltip) {
    list.forEach((el) => new bootstrap.Tooltip(el));
  }
}

function initPasswordToggles() {
  document.querySelectorAll('[data-toggle-password]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const inputId = btn.getAttribute('data-toggle-password');
      const icon = btn.querySelector('.material-symbols-outlined');
      const input = document.getElementById(inputId);
      if (!input) return;

      if (input.type === 'password') {
        input.type = 'text';
        if (icon) icon.textContent = 'visibility_off';
      } else {
        input.type = 'password';
        if (icon) icon.textContent = 'visibility';
      }
    });
  });
}

function renderSidebarLocalUser() {
  const user = carregarPerfilLocal();
  const sidebarName = document.getElementById('sidebarUserName');
  const sidebarHandle = document.getElementById('sidebarUserHandle');
  const accountActionLink = document.getElementById('sidebarAccountAction');

  if (user) {
    if (sidebarName) sidebarName.textContent = user.nome;
    if (sidebarHandle) sidebarHandle.textContent = user.email;
    if (accountActionLink) {
      accountActionLink.title = 'Sair da conta';
      accountActionLink.addEventListener('click', (e) => {
        e.preventDefault();
        limparPerfilLocal();
        SonoraSpotify.logout();
        window.location.assign('login.html');
      });
    }
  } else {
    if (sidebarName) sidebarName.textContent = 'Visitante';
    if (sidebarHandle) sidebarHandle.textContent = 'Faça login para conectar';
    if (accountActionLink) {
      accountActionLink.href = 'login.html';
      accountActionLink.title = 'Entrar / Criar conta';
    }
  }
}

function renderSpotifyConnectedState(spotifyUser) {
  const connectBtn = document.getElementById('sidebarSpotifyConnectBtn');
  const logoutBtn = document.getElementById('sidebarSpotifyLogoutBtn');
  const sidebarAvatar = document.getElementById('sidebarUserAvatar');
  const sidebarName = document.getElementById('sidebarUserName');
  const sidebarHandle = document.getElementById('sidebarUserHandle');

  if (connectBtn) connectBtn.classList.add('d-none');
  if (logoutBtn) logoutBtn.classList.remove('d-none');

  const localUser = carregarPerfilLocal();
  const spotifyName = spotifyUser.display_name || spotifyUser.account_id || 'Spotify';
  const avatarUrl =
    Array.isArray(spotifyUser.images) && spotifyUser.images.length > 0 && spotifyUser.images[0].url
      ? spotifyUser.images[0].url
      : null;

  if (!localUser && sidebarName) {
    sidebarName.textContent = spotifyName;
  }
  if (sidebarHandle) {
    sidebarHandle.textContent = localUser
      ? `${localUser.email} • Spotify`
      : `${spotifyName} • Spotify`;
  }
  if (sidebarAvatar && avatarUrl) {
    sidebarAvatar.src = avatarUrl;
    sidebarAvatar.removeAttribute('srcset');
  }
}

function renderSpotifyDisconnectedState() {
  const localUser = carregarPerfilLocal();
  const connectBtn = document.getElementById('sidebarSpotifyConnectBtn');
  const logoutBtn = document.getElementById('sidebarSpotifyLogoutBtn');
  if (connectBtn) {
    // Só exibe o botão Conectar Spotify se o usuário estiver logado na conta Sonora FM
    connectBtn.classList.toggle('d-none', !localUser);
  }
  if (logoutBtn) logoutBtn.classList.add('d-none');
}

function bindSpotifyButtons() {
  document.querySelectorAll('[data-spotify-login]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      if (!carregarPerfilLocal()) {
        showGlobalAlert(
          'Você precisa estar logado em uma conta do Sonora FM antes de conectar o Spotify.',
          'warning'
        );
        return;
      }
      try {
        await SonoraSpotify.startLogin(window.location.href);
      } catch (err) {
        showGlobalAlert(err.message, 'danger');
      }
    });
  });

  document.querySelectorAll('[data-spotify-logout]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      SonoraSpotify.logout();
      renderSpotifyDisconnectedState();
      renderSidebarLocalUser();
      showGlobalAlert('Conta Spotify desconectada.', 'info');
      window.dispatchEvent(new CustomEvent('sonora:spotify-changed'));
    });
  });
}

async function initGlobalApp() {
  initTooltips();
  initPasswordToggles();
  renderSidebarLocalUser();
  bindSpotifyButtons();

  const callbackResult = await SonoraSpotify.handleCallbackIfPresent();
  if (callbackResult.redirecting) return;

  if (callbackResult.error) {
    showGlobalAlert(callbackResult.error, 'danger');
  } else if (callbackResult.success) {
    showGlobalAlert('Spotify conectado com sucesso ao Sonora FM!', 'success');
  }

  if (SonoraSpotify.isInvalidLocalHost()) {
    showGlobalAlert(
      'Você abriu o site via localhost. Para o login do Spotify funcionar, acesse usando http://127.0.0.1 na barra de endereços.',
      'warning'
    );
  }

  let spotifyProfile = null;
  const localUser = carregarPerfilLocal();
  if (localUser && SonoraSpotify.isAuthenticated()) {
    try {
      spotifyProfile = await SonoraSpotify.getCurrentUser();
      renderSpotifyConnectedState(spotifyProfile);
    } catch (err) {
      if (err.status === 401) {
        renderSpotifyDisconnectedState();
      }
      showGlobalAlert(err.message, 'warning');
    }
  } else {
    renderSpotifyDisconnectedState();
  }

  window.sonoraAppState = {
    localUser: carregarPerfilLocal(),
    spotifyProfile
  };
  window.dispatchEvent(new CustomEvent('sonora:ready', { detail: window.sonoraAppState }));
}

document.addEventListener('DOMContentLoaded', initGlobalApp);
