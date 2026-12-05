/**
 * Sonora FM - Controlador da página Músicas Avaliadas (index.html)
 * Exibe APENAS itens que possuem avaliação (avaliado === true).
 * Permite pesquisar músicas/álbuns no Spotify dentro do modal e salvar com avaliação.
 */

import { ItemBiblioteca } from '../model/avaliacao.model.js';
import {
  listarItens,
  removerItemBiblioteca,
  salvarItemBiblioteca
} from '../service/api.service.js';
import { SonoraSpotify } from '../service/spotify.service.js';
import {
  carregarPerfilLocal,
  carregarPreferencias,
  salvarPreferencias
} from '../service/storage.service.js';
import { pickBestCover, showGlobalAlert } from '../main.js';
import { REGEX_DATA, validarComRegex } from '../util/validators.util.js';

document.addEventListener('DOMContentLoaded', () => {
  const $ = window.jQuery;
  const tracksContainer = document.getElementById('tracksContainer');
  const feedbackArea = document.getElementById('tracksFeedbackArea');
  const totalBadge = document.getElementById('ratedCountBadge');

  // Elementos do modal de busca Spotify + avaliação
  const modalSearchInput = document.getElementById('modalSpotifySearchInput');
  const modalSearchBtn = document.getElementById('modalSpotifySearchBtn');
  const modalResultsBox = document.getElementById('modalSpotifyResults');
  const selectedBox = document.getElementById('selectedSpotifyItemBox');
  const ratingForm = document.getElementById('ratingModalForm');
  const listenDateInput = document.getElementById('listenDateInput');

  // ID 21: Plugin jQuery Mask no campo de data em que ouviu a faixa
  if ($ && $.fn && $.fn.mask && listenDateInput) {
    $('#listenDateInput').mask('00/00/0000');
  }

  if (listenDateInput) {
    listenDateInput.addEventListener('input', () => {
      validarComRegex(
        listenDateInput,
        REGEX_DATA,
        'Informe uma data válida no formato DD/MM/AAAA.'
      );
    });
  }

  // ID 21: Plugin jQuery Mask no campo de data em que ouviu a faixa
  if ($ && $.fn && $.fn.mask && listenDateInput) {
    $('#listenDateInput').mask('00/00/0000');
  }

  if (listenDateInput) {
    listenDateInput.addEventListener('input', () => {
      validarComRegex(listenDateInput, REGEX_DATA, 'Informe uma data válida no formato DD/MM/AAAA.');
    });
  }

  let itensAvaliados = [];
  let itemSpotifySelecionado = null;
  let filtroAtual = carregarPreferencias().filtroAtivo || 'all';

  function getUsuarioAtivo() {
    return carregarPerfilLocal();
  }

  function renderFeedback(message, type = 'info') {
    if (!feedbackArea) return;
    feedbackArea.textContent = '';
    if (!message) return;

    const div = document.createElement('div');
    div.className = `alert alert-${type} font-mono small mb-4`;
    div.textContent = message;
    feedbackArea.appendChild(div);
  }

  function aplicarFiltroVisual() {
    const filtrados = itensAvaliados.filter((item) => {
      if (filtroAtual === '5.0') return Number(item.nota) === 5;
      if (filtroAtual === '4.0+') return Number(item.nota) >= 4;
      if (filtroAtual === 'fav') return Boolean(item.favorita);
      return true;
    });

    if (totalBadge) {
      totalBadge.textContent = `${itensAvaliados.length} AVALIADAS`;
    }

    if (!$) return;
    const $container = $(tracksContainer);
    $container.empty();

    if (filtrados.length === 0) {
      const emptyCard = $('<div>')
        .addClass('col-12')
        .append(
          $('<div>')
            .addClass('card-sonora text-center py-5 font-mono')
            .append(
              $('<h5>').addClass('font-title text-white mb-2').text('Nenhuma música avaliada ainda')
            )
            .append(
              $('<p>')
                .addClass('text-secondary small mb-3')
                .text(
                  'Use o botão "Nova Avaliação" para buscar uma música ou álbum no Spotify e registrar sua nota.'
                )
            )
        );
      $container.append(emptyCard);
      return;
    }

    filtrados.forEach((item) => {
      const col = $('<div>').addClass('col-12 col-md-6 col-lg-4 track-card-item');
      const card = $('<div>').addClass(
        'card-sonora h-100 d-flex flex-column justify-content-between'
      );

      const top = $('<div>').addClass(
        'd-flex align-items-start justify-content-between gap-3 mb-3'
      );
      const left = $('<div>').addClass('d-flex align-items-center gap-3 min-w-0');

      const img = $('<img>')
        .addClass('spotify-track-cover')
        .attr('src', item.capaUrl || 'assets/img/album-neon-horizons-400w.webp')
        .attr('alt', `Capa de ${item.titulo}`);

      const info = $('<div>').addClass('min-w-0');
      const title = $('<h3>')
        .addClass('font-title fs-5 text-white mb-0 text-truncate')
        .text(item.titulo)
        .attr('title', item.titulo);
      const sub = $('<p>')
        .addClass('font-mono text-secondary small mb-0 text-truncate')
        .text(`${item.artista} // ${item.duracao || '--:--'}`);

      info.append(title, sub);
      left.append(img, info);

      const removeBtn = $('<button>')
        .attr('type', 'button')
        .addClass('btn btn-sm btn-outline-secondary border-secondary-subtle text-secondary')
        .attr('title', 'Remover da biblioteca')
        .html('<span class="material-symbols-outlined fs-6">delete</span>')
        .on('click', async () => {
          try {
            await removerItemBiblioteca(item.id);
            await carregarAvaliados();
          } catch (err) {
            renderFeedback(err.message, 'danger');
          }
        });

      top.append(left, removeBtn);

      const commentEl = item.comentario
        ? $('<p>').addClass('font-mono text-secondary small mb-3').text(`"${item.comentario}"`)
        : null;

      const footer = $('<div>').addClass(
        'd-flex align-items-center justify-content-between gap-2 pt-3 border-top border-secondary-subtle'
      );
      const leftMeta = $('<div>').addClass('d-flex align-items-center gap-2');
      leftMeta.append(
        $('<span>')
          .addClass('badge-synth')
          .text(item.genero || 'SPOTIFY')
      );

      if (item.favorita) {
        leftMeta.append(
          $('<span>').addClass('material-symbols-outlined fill text-danger fs-6').text('favorite')
        );
      }

      const rightMeta = $('<div>').addClass('d-flex align-items-center gap-2');
      rightMeta.append(
        $('<div>')
          .addClass('rating-star-yellow')
          .append($('<span>').addClass('material-symbols-outlined fill fs-6').text('star'))
          .append($('<span>').text(Number(item.nota).toFixed(1)))
      );

      if (item.spotifyUrl) {
        rightMeta.append(
          $('<a>')
            .addClass('spotify-attribution-pill')
            .attr('href', item.spotifyUrl)
            .attr('target', '_blank')
            .attr('rel', 'noopener noreferrer')
            .text('Spotify ↗')
        );
      }

      footer.append(leftMeta, rightMeta);
      card.append(top);
      if (commentEl) card.append(commentEl);
      card.append(footer);
      col.append(card);

      // ID 20: Animação jQuery na inserção dos cards
      col.hide().appendTo($container).fadeIn(220);
    });
  }

  async function carregarAvaliados() {
    const user = getUsuarioAtivo();
    if (!user) {
      itensAvaliados = [];
      renderFeedback(
        'Nenhuma conta ativa no momento. Crie uma conta em Cadastro ou faça Login para salvar e ver suas músicas avaliadas.',
        'warning'
      );
      aplicarFiltroVisual();
      return;
    }

    try {
      const todosItens = await listarItens(user.email);
      // Regra de negócio: apenas itens avaliados aparecem em Músicas Avaliadas
      itensAvaliados = todosItens.filter((item) => Boolean(item.avaliado));
      renderFeedback('');
      aplicarFiltroVisual();
    } catch (err) {
      itensAvaliados = [];
      renderFeedback(err.message, 'danger');
      aplicarFiltroVisual();
    }
  }

  // ID 14 & ID 20: Filtros com jQuery persistindo a preferência no Web Storage
  if ($) {
    $('[data-filter]').each(function () {
      const btnFilter = $(this).attr('data-filter');
      $(this).toggleClass('active', btnFilter === filtroAtual);
    });

    $('[data-filter]').on('click', function (e) {
      e.preventDefault();
      $('[data-filter]').removeClass('active');
      $(this).addClass('active');
      filtroAtual = $(this).attr('data-filter');
      salvarPreferencias({ filtroAtivo: filtroAtual });
      aplicarFiltroVisual();
    });
  }

  // Busca no Spotify dentro do Modal "Nova Avaliação"
  async function buscarNoSpotifyParaModal() {
    const query = (modalSearchInput?.value || '').trim();
    if (!query || !modalResultsBox) return;

    modalResultsBox.textContent = '';

    if (!getUsuarioAtivo()) {
      const alertBox = document.createElement('div');
      alertBox.className = 'alert alert-warning font-mono small';
      alertBox.textContent =
        'Faça login ou crie uma conta no Sonora FM antes de conectar o Spotify e avaliar músicas.';
      modalResultsBox.appendChild(alertBox);
      return;
    }

    if (!SonoraSpotify.isAuthenticated()) {
      const alertBox = document.createElement('div');
      alertBox.className =
        'alert alert-warning font-mono small d-flex justify-content-between align-items-center gap-2';
      const span = document.createElement('span');
      span.textContent = 'Conecte sua conta Spotify para pesquisar músicas e álbuns.';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-sm btn-sonora-primary';
      btn.textContent = 'Conectar Spotify';
      btn.addEventListener('click', () => SonoraSpotify.startLogin(window.location.href));
      alertBox.append(span, btn);
      modalResultsBox.appendChild(alertBox);
      return;
    }

    modalResultsBox.innerHTML =
      '<p class="font-mono small text-secondary mb-2">Buscando no catálogo Spotify...</p>';

    try {
      const res = await SonoraSpotify.searchCatalog(query, 'track,album', 5);
      const tracks = (res.tracks && res.tracks.items) || [];
      const albums = (res.albums && res.albums.items) || [];

      const combinados = [
        ...tracks.map((t) => ({
          tipo: 'track',
          spotifyUri: t.uri,
          titulo: t.name,
          artista: (t.artists || []).map((a) => a.name).join(', '),
          albumNome: t.album ? t.album.name : '',
          capaUrl: pickBestCover(t.album && t.album.images),
          duracao: SonoraSpotify.formatDuration(t.duration_ms),
          spotifyUrl: t.external_urls ? t.external_urls.spotify : 'https://open.spotify.com'
        })),
        ...albums.map((a) => ({
          tipo: 'album',
          spotifyUri: a.uri,
          titulo: a.name,
          artista: (a.artists || []).map((ar) => ar.name).join(', '),
          albumNome: a.name,
          capaUrl: pickBestCover(a.images),
          duracao: `${a.total_tracks || '?'} faixas`,
          spotifyUrl: a.external_urls ? a.external_urls.spotify : 'https://open.spotify.com'
        }))
      ];

      modalResultsBox.textContent = '';
      if (combinados.length === 0) {
        modalResultsBox.innerHTML =
          '<p class="font-mono small text-secondary mb-2">Nenhum resultado encontrado no Spotify.</p>';
        return;
      }

      combinados.forEach((entry) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className =
          'w-100 text-start p-2 mb-2 rounded bg-dark border border-secondary-subtle d-flex align-items-center gap-3 text-white';

        const img = document.createElement('img');
        img.src = entry.capaUrl;
        img.alt = entry.titulo;
        img.className = 'spotify-track-cover';

        const info = document.createElement('div');
        info.className = 'min-w-0 flex-grow-1';
        const t = document.createElement('div');
        t.className = 'font-title small fw-bold text-truncate';
        t.textContent = entry.titulo;
        const sub = document.createElement('div');
        sub.className = 'font-mono text-secondary text-truncate';
        sub.style.fontSize = '0.72rem';
        sub.textContent = `${entry.artista} • ${entry.tipo === 'album' ? 'Álbum' : 'Música'}`;
        info.append(t, sub);

        btn.append(img, info);
        btn.addEventListener('click', () => {
          itemSpotifySelecionado = entry;
          renderSelectedItemPreview();
          modalResultsBox.textContent = '';
        });

        modalResultsBox.appendChild(btn);
      });
    } catch (err) {
      modalResultsBox.textContent = '';
      const errDiv = document.createElement('div');
      errDiv.className = 'alert alert-danger font-mono small';
      errDiv.textContent = err.message;
      modalResultsBox.appendChild(errDiv);
    }
  }

  function renderSelectedItemPreview() {
    if (!selectedBox) return;
    selectedBox.textContent = '';
    if (!itemSpotifySelecionado) {
      selectedBox.classList.add('d-none');
      return;
    }

    selectedBox.classList.remove('d-none');
    const wrap = document.createElement('div');
    wrap.className = 'd-flex align-items-center gap-3 p-2 rounded border border-primary bg-dark';

    const img = document.createElement('img');
    img.src = itemSpotifySelecionado.capaUrl;
    img.alt = itemSpotifySelecionado.titulo;
    img.className = 'spotify-track-cover';

    const info = document.createElement('div');
    info.className = 'min-w-0 flex-grow-1';
    const title = document.createElement('div');
    title.className = 'font-title text-white small fw-bold text-truncate';
    title.textContent = itemSpotifySelecionado.titulo;
    const artist = document.createElement('div');
    artist.className = 'font-mono text-primary small text-truncate';
    artist.textContent = itemSpotifySelecionado.artista;

    info.append(title, artist);
    wrap.append(img, info);
    selectedBox.appendChild(wrap);
  }

  if (modalSearchBtn) {
    modalSearchBtn.addEventListener('click', buscarNoSpotifyParaModal);
  }
  if (modalSearchInput) {
    modalSearchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        buscarNoSpotifyParaModal();
      }
    });
  }

  // Submissão do formulário do modal (ID 11, ID 13, ID 22)
  if (ratingForm) {
    ratingForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      e.stopPropagation();

      const user = getUsuarioAtivo();
      if (!user) {
        showGlobalAlert(
          'Crie ou entre na sua conta antes de registrar avaliações.',
          'warning',
          'modalFormAlert'
        );
        return;
      }

      if (!itemSpotifySelecionado) {
        showGlobalAlert(
          'Pesquise e selecione uma música ou álbum do Spotify primeiro.',
          'warning',
          'modalFormAlert'
        );
        return;
      }

      const dataOk = validarComRegex(
        listenDateInput,
        REGEX_DATA,
        'Informe uma data válida no formato DD/MM/AAAA.'
      );
      ratingForm.classList.add('was-validated');
      if (!dataOk || !ratingForm.checkValidity()) return;

      const nota = document.getElementById('ratingSelect').value;
      const genero = document.getElementById('ratingGenreSelect').value;
      const dataEscuta = listenDateInput ? listenDateInput.value.trim() : '';
      const favorita = document.getElementById('ratingFavoriteCheck').checked;
      const syncSpotify = document.getElementById('syncSpotifyLibraryCheck').checked;
      const comentario = document.getElementById('commentInput').value.trim();

      const novoItem = new ItemBiblioteca({
        usuarioEmail: user.email,
        spotifyUri: itemSpotifySelecionado.spotifyUri,
        tipo: itemSpotifySelecionado.tipo,
        titulo: itemSpotifySelecionado.titulo,
        artista: itemSpotifySelecionado.artista,
        albumNome: itemSpotifySelecionado.albumNome,
        capaUrl: itemSpotifySelecionado.capaUrl,
        duracao: itemSpotifySelecionado.duracao,
        genero,
        spotifyUrl: itemSpotifySelecionado.spotifyUrl,
        nota,
        dataEscuta,
        comentario,
        favorita,
        avaliado: true
      });

      try {
        await salvarItemBiblioteca(novoItem);

        if (syncSpotify && SonoraSpotify.isAuthenticated() && itemSpotifySelecionado.spotifyUri) {
          try {
            await SonoraSpotify.saveToLibrary(itemSpotifySelecionado.spotifyUri);
          } catch {
            // Não impede o salvamento local no JSON Server caso o usuário recuse escrita no Spotify
          }
        }

        itemSpotifySelecionado = null;
        renderSelectedItemPreview();
        ratingForm.reset();
        ratingForm.classList.remove('was-validated');

        const modalEl = document.getElementById('ratingModal');
        const modalInst = window.bootstrap && bootstrap.Modal.getInstance(modalEl);
        if (modalInst) modalInst.hide();

        showGlobalAlert(
          `"${novoItem.titulo}" salva na biblioteca e avaliada com sucesso!`,
          'success'
        );
        await carregarAvaliados();
      } catch (err) {
        showGlobalAlert(err.message, 'danger', 'modalFormAlert');
      }
    });
  }

  carregarAvaliados();
});
