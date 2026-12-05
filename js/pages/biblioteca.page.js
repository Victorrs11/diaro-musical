/**
 * Sonora FM - Controlador da página Perfil & Biblioteca (biblioteca.html)
 * Exibe dados do usuário ativo e TODOS os itens salvos na biblioteca (com e sem avaliação),
 * permitindo avaliar itens pendentes ou removê-los via JSON Server.
 */

import {
  atualizarItemBiblioteca,
  listarItens,
  removerItemBiblioteca
} from '../service/api.service.js';
import { carregarPerfilLocal } from '../service/storage.service.js';
import { showGlobalAlert } from '../main.js';

document.addEventListener('DOMContentLoaded', () => {
  const $ = window.jQuery;
  const libraryGrid = document.getElementById('libraryItemsGrid');
  const feedbackArea = document.getElementById('libraryFeedbackArea');

  let todosItens = [];
  let filtroBiblioteca = 'all';

  function getUsuarioAtivo() {
    return carregarPerfilLocal();
  }

  function renderPerfilCabecalho(spotifyProfile = null) {
    const user = getUsuarioAtivo();
    const profileName = document.getElementById('profileDisplayName');
    const profileHandle = document.getElementById('profileHandle');
    const profileBio = document.getElementById('profileBio');
    const profilePlatformBadge = document.getElementById('profilePlatformBadge');
    const profileMemberSince = document.getElementById('profileMemberSince');
    const profileAvatar = document.getElementById('profileAvatarImg');
    const profileSpotifyLink = document.getElementById('profileSpotifyLink');

    if (user) {
      if (profileName) profileName.textContent = user.nome;
      if (profileHandle) profileHandle.textContent = `// ${user.email}`;
      if (profilePlatformBadge) profilePlatformBadge.textContent = user.plataforma || 'Spotify';
      if (profileBio) {
        profileBio.textContent = `Conta ativa no Sonora FM sincronizada com ${user.plataforma || 'Spotify'}.`;
      }
      if (profileMemberSince && user.criadoEm) {
        const dt = new Date(user.criadoEm);
        profileMemberSince.textContent = `Membro desde ${dt.toLocaleDateString('pt-BR')}`;
      }
    } else {
      if (profileName) profileName.textContent = 'Visitante';
      if (profileHandle) profileHandle.textContent = '// Sem conta conectada';
      if (profileBio) {
        profileBio.textContent =
          'Crie sua conta do zero na página de Cadastro para montar sua biblioteca pessoal.';
      }
    }

    if (spotifyProfile) {
      const avatarUrl =
        Array.isArray(spotifyProfile.images) && spotifyProfile.images.length > 0
          ? spotifyProfile.images[0].url
          : null;
      if (profileAvatar && avatarUrl) {
        profileAvatar.src = avatarUrl;
        profileAvatar.removeAttribute('srcset');
      }
      if (
        profileSpotifyLink &&
        spotifyProfile.external_urls &&
        spotifyProfile.external_urls.spotify
      ) {
        profileSpotifyLink.href = spotifyProfile.external_urls.spotify;
        profileSpotifyLink.classList.remove('d-none');
      }
    }
  }

  function atualizarMetricas() {
    const totalEl = document.getElementById('statTotalItens');
    const avaliadosEl = document.getElementById('statTotalAvaliados');
    const mediaEl = document.getElementById('statMediaNotas');
    const generoEl = document.getElementById('statGeneroPrincipal');

    const avaliados = todosItens.filter((i) => Boolean(i.avaliado));
    const somaNotas = avaliados.reduce((acc, i) => acc + (Number(i.nota) || 0), 0);
    const media = avaliados.length > 0 ? (somaNotas / avaliados.length).toFixed(1) : '0.0';

    const contagemGeneros = {};
    todosItens.forEach((i) => {
      const g = i.genero || 'OUTRO';
      contagemGeneros[g] = (contagemGeneros[g] || 0) + 1;
    });
    const topGenero = Object.entries(contagemGeneros).sort((a, b) => b[1] - a[1])[0]?.[0] || '--';

    if (totalEl) totalEl.textContent = String(todosItens.length);
    if (avaliadosEl) avaliadosEl.textContent = String(avaliados.length);
    if (mediaEl) mediaEl.textContent = `${media}★`;
    if (generoEl) generoEl.textContent = topGenero;
  }

  function renderBiblioteca() {
    if (!$ || !libraryGrid) return;
    const $grid = $(libraryGrid);
    $grid.empty();

    const filtrados = todosItens.filter((item) => {
      if (filtroBiblioteca === 'rated') return Boolean(item.avaliado);
      if (filtroBiblioteca === 'unrated') return !item.avaliado;
      return true;
    });

    if (filtrados.length === 0) {
      $grid.append(
        $('<div>')
          .addClass('col-12')
          .append(
            $('<div>')
              .addClass('card-sonora text-center py-5 font-mono')
              .append($('<h4>').addClass('font-title text-white mb-2').text('Biblioteca vazia'))
              .append(
                $('<p>')
                  .addClass('text-secondary small mb-3')
                  .text(
                    'Busque músicas e álbuns na aba Descoberta ou avalie em Músicas Avaliadas para preencher sua biblioteca.'
                  )
              )
              .append(
                $('<a>')
                  .addClass('btn btn-sm btn-sonora-primary')
                  .attr('href', 'descoberta.html')
                  .text('Ir para Descoberta')
              )
          )
      );
      return;
    }

    filtrados.forEach((item) => {
      const col = $('<div>').addClass('col-12 col-sm-6 col-lg-3');
      const card = $('<div>').addClass(
        'card-sonora h-100 d-flex flex-column justify-content-between'
      );

      const frame = $('<div>').addClass('album-cover-frame');
      const img = $('<img>')
        .attr('src', item.capaUrl || 'assets/img/album-neon-horizons-400w.webp')
        .attr('alt', `Capa de ${item.titulo}`);

      const typeBadge = $('<span>')
        .addClass(
          'position-absolute top-0 start-0 m-2 badge bg-dark bg-opacity-75 text-primary border border-primary font-mono'
        )
        .css('font-size', '0.625rem')
        .text(item.tipo === 'album' ? 'ÁLBUM' : 'FAIXA');

      const statusBadge = $('<span>')
        .addClass(
          'position-absolute bottom-0 end-0 m-2 badge bg-dark bg-opacity-75 font-mono d-flex align-items-center gap-1'
        )
        .css('font-size', '0.625rem')
        .addClass(
          item.avaliado
            ? 'text-warning border border-warning'
            : 'text-secondary border border-secondary'
        )
        .text(item.avaliado ? `★ ${Number(item.nota).toFixed(1)}` : 'Sem nota');

      frame.append(img, typeBadge, statusBadge);

      const body = $('<div>');
      const title = $('<h4>')
        .addClass('font-title fs-6 text-white mb-1 text-truncate')
        .text(item.titulo)
        .attr('title', item.titulo);
      const artist = $('<p>')
        .addClass('font-mono text-secondary small mb-2 text-truncate')
        .text(item.artista)
        .attr('title', item.artista);

      const actions = $('<div>').addClass(
        'd-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 border-top border-secondary-subtle'
      );

      if (!item.avaliado) {
        const rateBtn = $('<button>')
          .attr('type', 'button')
          .addClass('btn btn-sm btn-sonora-primary font-mono py-1 px-2')
          .css('font-size', '0.7rem')
          .text('★ Avaliar')
          .on('click', () => abrirModalAvaliacaoRapida(item));
        actions.append(rateBtn);
      } else {
        actions.append(
          $('<span>')
            .addClass('badge-synth')
            .text(item.genero || 'AVALIADO')
        );
      }

      const rightBtns = $('<div>').addClass('d-flex align-items-center gap-1 ms-auto');
      if (item.spotifyUrl) {
        rightBtns.append(
          $('<a>')
            .addClass('spotify-attribution-pill')
            .attr('href', item.spotifyUrl)
            .attr('target', '_blank')
            .attr('rel', 'noopener noreferrer')
            .text('Spotify ↗')
        );
      }
      rightBtns.append(
        $('<button>')
          .attr('type', 'button')
          .addClass('btn btn-sm btn-outline-secondary py-0 px-1')
          .attr('title', 'Remover da biblioteca')
          .html('<span class="material-symbols-outlined fs-6">delete</span>')
          .on('click', async () => {
            try {
              await removerItemBiblioteca(item.id);
              await carregarBiblioteca();
            } catch (err) {
              showGlobalAlert(err.message, 'danger', 'libraryFeedbackArea');
            }
          })
      );

      actions.append(rightBtns);
      body.append(title, artist, actions);
      card.append(frame, body);
      col.append(card);

      col.hide().appendTo($grid).fadeIn(220);
    });
  }

  function abrirModalAvaliacaoRapida(item) {
    const modalEl = document.getElementById('quickRateModal');
    const idInput = document.getElementById('quickRateItemId');
    const titleLabel = document.getElementById('quickRateTrackTitle');

    if (!modalEl || !idInput || !titleLabel) return;
    idInput.value = item.id;
    titleLabel.textContent = `${item.titulo} — ${item.artista}`;

    if (window.bootstrap && bootstrap.Modal) {
      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    }
  }

  const quickRateForm = document.getElementById('quickRateForm');
  if (quickRateForm) {
    quickRateForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('quickRateItemId').value;
      const nota = Number(document.getElementById('quickRateNota').value);
      const genero = document.getElementById('quickRateGenero').value;
      const favorita = document.getElementById('quickRateFav').checked;
      const comentario = document.getElementById('quickRateComment').value.trim();

      try {
        await atualizarItemBiblioteca(id, {
          nota,
          genero,
          favorita,
          comentario,
          avaliado: true
        });
        const modalEl = document.getElementById('quickRateModal');
        const inst = window.bootstrap && bootstrap.Modal.getInstance(modalEl);
        if (inst) inst.hide();
        quickRateForm.reset();
        showGlobalAlert(
          'Avaliação salva! Agora este item também aparece em Músicas Avaliadas.',
          'success',
          'libraryFeedbackArea'
        );
        await carregarBiblioteca();
      } catch (err) {
        showGlobalAlert(err.message, 'danger', 'libraryFeedbackArea');
      }
    });
  }

  async function carregarBiblioteca() {
    const user = getUsuarioAtivo();
    if (!user) {
      todosItens = [];
      atualizarMetricas();
      renderBiblioteca();
      if (feedbackArea) {
        showGlobalAlert(
          'Crie sua conta em Cadastro para salvar músicas na sua biblioteca pessoal.',
          'warning',
          'libraryFeedbackArea'
        );
      }
      return;
    }

    try {
      todosItens = await listarItens(user.email);
      if (feedbackArea) feedbackArea.textContent = '';
      atualizarMetricas();
      renderBiblioteca();
    } catch (err) {
      todosItens = [];
      atualizarMetricas();
      renderBiblioteca();
      showGlobalAlert(err.message, 'danger', 'libraryFeedbackArea');
    }
  }

  if ($) {
    $('[data-library-filter]').on('click', function () {
      $('[data-library-filter]').removeClass('active');
      $(this).addClass('active');
      filtroBiblioteca = $(this).attr('data-library-filter');
      renderBiblioteca();
    });
  }

  window.addEventListener('sonora:ready', (e) => {
    renderPerfilCabecalho(e.detail && e.detail.spotifyProfile);
  });

  renderPerfilCabecalho();
  carregarBiblioteca();
});
