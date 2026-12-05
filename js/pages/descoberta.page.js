/**
 * Sonora FM - Controlador da página Descoberta (descoberta.html)
 * Exibe músicas reais do Spotify e molda as recomendações conforme o usuário
 * cadastra/avalia novas músicas em sua biblioteca.
 */

import { ItemBiblioteca } from '../model/avaliacao.model.js';
import { listarItens, salvarItemBiblioteca } from '../service/api.service.js';
import { SonoraSpotify } from '../service/spotify.service.js';
import { carregarPerfilLocal } from '../service/storage.service.js';
import { pickBestCover, showGlobalAlert } from '../main.js';

document.addEventListener('DOMContentLoaded', () => {
  const $ = window.jQuery;
  const searchInput = document.getElementById('discoverySearchInput');
  const searchForm = document.getElementById('discoverySearchForm');
  const genreButtons = document.querySelectorAll('.sonora-genre-grid button');
  const rateModalForm = document.getElementById('discoveryRateForm');

  let itemParaAvaliar = null;
  let debounceTimer = null;

  function getUsuarioAtivo() {
    return carregarPerfilLocal();
  }

  /**
   * Analisa os itens cadastrados pelo usuário e escolhe a melhor consulta
   * dinâmica para moldar as recomendações do Spotify ao gosto atual dele.
   */
  function calcularPerfilDeRecomendacao(itensBiblioteca, usuarioLocal) {
    const urisJaSalvas = new Set(itensBiblioteca.map((i) => i.spotifyUri).filter(Boolean));

    if (itensBiblioteca.length === 0) {
      const generoBase = (usuarioLocal && usuarioLocal.generoFavorito) || 'synthwave';
      return {
        query: generoBase,
        motivo: `Baseado no seu gênero inicial (${generoBase}). Avalie músicas para personalizar ainda mais!`,
        urisJaSalvas
      };
    }

    const pesosArtistas = new Map();
    const pesosGeneros = new Map();

    itensBiblioteca.forEach((item, index) => {
      // Itens avaliados com nota alta e itens mais recentes têm peso maior
      const pesoNota = item.avaliado ? Number(item.nota) : 3;
      const pesoRecencia = index >= itensBiblioteca.length - 3 ? 1.5 : 1;
      const pesoTotal = pesoNota * pesoRecencia;

      const primeiroArtista = (item.artista || '').split(',')[0].trim();
      if (primeiroArtista) {
        pesosArtistas.set(primeiroArtista, (pesosArtistas.get(primeiroArtista) || 0) + pesoTotal);
      }

      if (item.genero && item.genero !== 'OUTRO') {
        pesosGeneros.set(item.genero, (pesosGeneros.get(item.genero) || 0) + pesoTotal);
      }
    });

    const topArtista = [...pesosArtistas.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    const topGenero = [...pesosGeneros.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];

    if (topArtista) {
      const query = topGenero ? `artist:"${topArtista}" OR ${topGenero}` : `artist:"${topArtista}"`;
      return {
        query,
        motivo: `Moldado para você: inspirado em ${topArtista}${topGenero ? ` e no gênero ${topGenero}` : ''}.`,
        urisJaSalvas
      };
    }

    return {
      query: topGenero || 'synthwave',
      motivo: `Moldado para você com base no seu gênero principal (${topGenero || 'Synthwave'}).`,
      urisJaSalvas
    };
  }

  async function carregarRecomendacoesPersonalizadas() {
    const heroBox = document.getElementById('heroDiscoveryDeck');
    const recGrid = document.getElementById('spotifyRecommendationsGrid');
    const recReason = document.getElementById('recommendationsReasonLabel');
    const user = getUsuarioAtivo();

    if (!user) {
      if (recReason) {
        recReason.textContent =
          'Faça login ou crie sua conta no Sonora FM para conectar o Spotify e receber recomendações.';
      }
      if (heroBox) {
        heroBox.innerHTML = `
          <div class="text-center p-4">
            <p class="font-mono text-secondary small mb-3">Entre ou crie uma conta no Sonora FM primeiro para poder conectar o Spotify.</p>
            <a href="login.html" class="btn btn-sonora-primary btn-sm me-2">Entrar</a>
            <a href="cadastro.html" class="btn btn-outline-secondary btn-sm">Criar conta</a>
          </div>
        `;
      }
      if (recGrid) recGrid.textContent = '';
      return;
    }

    if (!SonoraSpotify.isAuthenticated()) {
      if (recReason) {
        recReason.textContent =
          'Conecte sua conta Spotify para gerar recomendações reais em tempo real.';
      }
      if (heroBox) {
        heroBox.innerHTML = `
          <div class="text-center p-4">
            <p class="font-mono text-secondary small mb-3">Conecte sua conta Spotify para exibir músicas reais e recomendações personalizadas.</p>
            <button type="button" data-spotify-login class="btn btn-sonora-primary btn-sm">Conectar Spotify</button>
          </div>
        `;
        heroBox.querySelector('[data-spotify-login]')?.addEventListener('click', () => {
          SonoraSpotify.startLogin(window.location.href);
        });
      }
      if (recGrid) recGrid.textContent = '';
      return;
    }

    let itensUsuario = [];
    if (user) {
      try {
        itensUsuario = await listarItens(user.email);
      } catch {
        itensUsuario = [];
      }
    }

    const { query, motivo, urisJaSalvas } = calcularPerfilDeRecomendacao(itensUsuario, user);
    if (recReason) recReason.textContent = motivo;

    try {
      const data = await SonoraSpotify.searchCatalog(query, 'track', 10);
      const todasFaixas = (data && data.tracks && data.tracks.items) || [];
      const recomendadas = todasFaixas.filter((t) => !urisJaSalvas.has(t.uri));
      const listaFinal = recomendadas.length > 0 ? recomendadas : todasFaixas;

      if (listaFinal.length === 0) {
        if (heroBox) heroBox.textContent = 'Nenhuma recomendação encontrada no momento.';
        if (recGrid) recGrid.textContent = '';
        return;
      }

      renderHeroTrack(listaFinal[0], motivo);
      renderRecommendationsGrid(listaFinal.slice(1, 7));
    } catch (err) {
      showGlobalAlert(err.message, 'danger', 'spotifyFeedbackArea');
    }
  }

  function renderHeroTrack(track, motivo) {
    const heroBox = document.getElementById('heroDiscoveryDeck');
    if (!heroBox || !track) return;

    const coverUrl = pickBestCover(track.album && track.album.images);
    const artistsNames = (track.artists || []).map((a) => a.name).join(', ');
    const albumName = track.album ? track.album.name : 'Single';
    const spotifyUrl =
      (track.external_urls && track.external_urls.spotify) || 'https://open.spotify.com';

    heroBox.textContent = '';

    const artCol = document.createElement('div');
    artCol.className = 'text-center';
    const artBox = document.createElement('div');
    artBox.className = 'discovery-art-box';
    const img = document.createElement('img');
    img.src = coverUrl;
    img.alt = `Capa de ${track.name}`;
    const badge = document.createElement('span');
    badge.className =
      'position-absolute top-0 start-0 m-2 badge bg-dark bg-opacity-75 text-primary border border-primary font-mono';
    badge.style.fontSize = '0.625rem';
    badge.textContent = 'SPOTIFY PICK';
    artBox.append(img, badge);
    artCol.appendChild(artBox);

    const infoCol = document.createElement('div');
    const reason = document.createElement('p');
    reason.className = 'font-mono text-warning small mb-1';
    reason.textContent = motivo;

    const title = document.createElement('h3');
    title.className = 'font-title sonora-hero-title text-white fw-bold mb-1';
    title.textContent = track.name;

    const sub = document.createElement('p');
    sub.className = 'font-mono text-secondary sonora-lead-text mb-3';
    sub.textContent = `${artistsNames} // Álbum: ${albumName} (${SonoraSpotify.formatDuration(track.duration_ms)})`;

    const btns = document.createElement('div');
    btns.className = 'd-flex flex-wrap align-items-center gap-2';

    const saveLibBtn = document.createElement('button');
    saveLibBtn.type = 'button';
    saveLibBtn.className = 'btn btn-sonora-pill btn-sm';
    saveLibBtn.textContent = '+ Salvar na Biblioteca';
    saveLibBtn.addEventListener('click', () =>
      salvarSemAvaliacao(normalizarItemSpotify(track, 'track'))
    );

    const rateBtn = document.createElement('button');
    rateBtn.type = 'button';
    rateBtn.className = 'btn btn-sonora-primary btn-sm';
    rateBtn.textContent = '★ Avaliar e Salvar';
    rateBtn.addEventListener('click', () =>
      abrirModalAvaliacao(normalizarItemSpotify(track, 'track'))
    );

    const openLink = document.createElement('a');
    openLink.href = spotifyUrl;
    openLink.target = '_blank';
    openLink.rel = 'noopener noreferrer';
    openLink.className = 'spotify-attribution-pill';
    openLink.textContent = 'Ouvir no Spotify ↗';

    btns.append(rateBtn, saveLibBtn, openLink);
    infoCol.append(reason, title, sub, btns);
    heroBox.append(artCol, infoCol);
  }

  function renderRecommendationsGrid(tracks) {
    const recGrid = document.getElementById('spotifyRecommendationsGrid');
    if (!recGrid || !$) return;

    const $grid = $(recGrid);
    $grid.empty();

    tracks.forEach((track) => {
      const normalized = normalizarItemSpotify(track, 'track');
      const cardCol = buildTrackCardElement(normalized);
      $(cardCol).hide().appendTo($grid).fadeIn(220);
    });
  }

  function normalizarItemSpotify(raw, tipo) {
    if (tipo === 'album') {
      return {
        tipo: 'album',
        spotifyUri: raw.uri,
        titulo: raw.name,
        artista: (raw.artists || []).map((a) => a.name).join(', '),
        albumNome: raw.name,
        capaUrl: pickBestCover(raw.images),
        duracao: `${raw.total_tracks || '?'} faixas`,
        releaseYear: raw.release_date ? raw.release_date.slice(0, 4) : 'ÁLBUM',
        spotifyUrl: (raw.external_urls && raw.external_urls.spotify) || 'https://open.spotify.com'
      };
    }

    return {
      tipo: 'track',
      spotifyUri: raw.uri,
      titulo: raw.name,
      artista: (raw.artists || []).map((a) => a.name).join(', '),
      albumNome: raw.album ? raw.album.name : 'Single',
      capaUrl: pickBestCover(raw.album && raw.album.images),
      duracao: SonoraSpotify.formatDuration(raw.duration_ms),
      spotifyUrl: (raw.external_urls && raw.external_urls.spotify) || 'https://open.spotify.com'
    };
  }

  async function salvarSemAvaliacao(itemNorm) {
    const user = getUsuarioAtivo();
    if (!user) {
      showGlobalAlert(
        'Crie uma conta na página Cadastro para salvar músicas na sua biblioteca.',
        'warning',
        'spotifyFeedbackArea'
      );
      return;
    }

    const novoItem = new ItemBiblioteca({
      usuarioEmail: user.email,
      ...itemNorm,
      avaliado: false,
      nota: null
    });

    try {
      await salvarItemBiblioteca(novoItem);
      if (SonoraSpotify.isAuthenticated() && itemNorm.spotifyUri) {
        try {
          await SonoraSpotify.saveToLibrary(itemNorm.spotifyUri);
        } catch {
          // Opcional no Spotify caso o token não permita escrita
        }
      }
      showGlobalAlert(
        `"${itemNorm.titulo}" salva na sua Biblioteca (sem avaliação — não aparece em Músicas Avaliadas).`,
        'success',
        'spotifyFeedbackArea'
      );
      await carregarRecomendacoesPersonalizadas();
    } catch (err) {
      showGlobalAlert(err.message, 'danger', 'spotifyFeedbackArea');
    }
  }

  function abrirModalAvaliacao(itemNorm) {
    const user = getUsuarioAtivo();
    if (!user) {
      showGlobalAlert(
        'Crie uma conta na página Cadastro antes de avaliar músicas.',
        'warning',
        'spotifyFeedbackArea'
      );
      return;
    }

    itemParaAvaliar = itemNorm;
    const label = document.getElementById('discoveryRateItemLabel');
    if (label) label.textContent = `${itemNorm.titulo} — ${itemNorm.artista}`;

    const modalEl = document.getElementById('discoveryRateModal');
    if (modalEl && window.bootstrap && bootstrap.Modal) {
      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    }
  }

  if (rateModalForm) {
    rateModalForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const user = getUsuarioAtivo();
      if (!user || !itemParaAvaliar) return;

      const nota = Number(document.getElementById('discoveryRateNota').value);
      const genero = document.getElementById('discoveryRateGenero').value;
      const favorita = document.getElementById('discoveryRateFav').checked;
      const comentario = document.getElementById('discoveryRateComment').value.trim();

      const novoItem = new ItemBiblioteca({
        usuarioEmail: user.email,
        ...itemParaAvaliar,
        genero,
        nota,
        favorita,
        comentario,
        avaliado: true
      });

      try {
        await salvarItemBiblioteca(novoItem);
        if (SonoraSpotify.isAuthenticated() && itemParaAvaliar.spotifyUri) {
          try {
            await SonoraSpotify.saveToLibrary(itemParaAvaliar.spotifyUri);
          } catch {
            // Segue mesmo se a gravação no Spotify falhar
          }
        }

        const modalEl = document.getElementById('discoveryRateModal');
        const inst = window.bootstrap && bootstrap.Modal.getInstance(modalEl);
        if (inst) inst.hide();
        rateModalForm.reset();

        showGlobalAlert(
          `"${novoItem.titulo}" avaliada! Suas recomendações foram atualizadas com base no novo gosto.`,
          'success',
          'spotifyFeedbackArea'
        );
        await carregarRecomendacoesPersonalizadas();
      } catch (err) {
        showGlobalAlert(err.message, 'danger', 'spotifyFeedbackArea');
      }
    });
  }

  function buildTrackCardElement(itemNorm) {
    const col = document.createElement('div');
    col.className = 'col-12 col-md-6 col-lg-4';

    const card = document.createElement('div');
    card.className = 'card-sonora h-100 d-flex flex-column justify-content-between';

    const topRow = document.createElement('div');
    topRow.className = 'd-flex align-items-start gap-3 mb-3';

    const cover = document.createElement('img');
    cover.className = 'spotify-track-cover';
    cover.src = itemNorm.capaUrl;
    cover.alt = `Capa de ${itemNorm.titulo}`;
    cover.loading = 'lazy';

    const info = document.createElement('div');
    info.className = 'min-w-0 flex-grow-1';

    const title = document.createElement('h4');
    title.className = 'font-title fs-6 text-white mb-1 text-truncate';
    title.textContent = itemNorm.titulo;
    title.title = itemNorm.titulo;

    const artistEl = document.createElement('p');
    artistEl.className = 'font-mono text-primary small mb-1 text-truncate';
    artistEl.textContent = itemNorm.artista;
    artistEl.title = itemNorm.artista;

    const metaEl = document.createElement('p');
    metaEl.className = 'font-mono text-secondary mb-0 text-truncate';
    metaEl.style.fontSize = '0.72rem';
    metaEl.textContent = `${itemNorm.albumNome} • ${itemNorm.duracao}`;

    info.append(title, artistEl, metaEl);
    topRow.append(cover, info);

    const footer = document.createElement('div');
    footer.className =
      'd-flex flex-wrap align-items-center justify-content-between gap-2 pt-3 border-top border-secondary-subtle';

    const btns = document.createElement('div');
    btns.className = 'd-flex align-items-center gap-1';

    const rateBtn = document.createElement('button');
    rateBtn.type = 'button';
    rateBtn.className = 'btn btn-sm btn-sonora-primary font-mono py-1 px-2';
    rateBtn.style.fontSize = '0.7rem';
    rateBtn.textContent = '★ Avaliar';
    rateBtn.addEventListener('click', () => abrirModalAvaliacao(itemNorm));

    const libBtn = document.createElement('button');
    libBtn.type = 'button';
    libBtn.className = 'btn btn-sm btn-sonora-pill font-mono py-1 px-2';
    libBtn.style.fontSize = '0.7rem';
    libBtn.textContent = '+ Biblioteca';
    libBtn.addEventListener('click', () => salvarSemAvaliacao(itemNorm));

    btns.append(rateBtn, libBtn);

    const spotifyLink = document.createElement('a');
    spotifyLink.className = 'spotify-attribution-pill';
    spotifyLink.href = itemNorm.spotifyUrl;
    spotifyLink.target = '_blank';
    spotifyLink.rel = 'noopener noreferrer';
    spotifyLink.textContent = 'Spotify ↗';

    footer.append(btns, spotifyLink);
    card.append(topRow, footer);
    col.appendChild(card);
    return col;
  }

  function buildAlbumCardElement(itemNorm) {
    const col = document.createElement('div');
    col.className = 'col-12 col-sm-6 col-lg-3';

    const card = document.createElement('div');
    card.className = 'card-sonora h-100 d-flex flex-column justify-content-between';

    const frame = document.createElement('div');
    frame.className = 'album-cover-frame';

    const cover = document.createElement('img');
    cover.src = itemNorm.capaUrl;
    cover.alt = `Capa do álbum ${itemNorm.titulo}`;
    cover.loading = 'lazy';

    const yearBadge = document.createElement('span');
    yearBadge.className =
      'position-absolute top-0 start-0 m-2 badge bg-dark bg-opacity-75 text-primary border border-primary font-mono';
    yearBadge.style.fontSize = '0.625rem';
    yearBadge.textContent = itemNorm.releaseYear;

    frame.append(cover, yearBadge);

    const body = document.createElement('div');
    const title = document.createElement('h4');
    title.className = 'font-title fs-6 text-white mb-1 text-truncate';
    title.textContent = itemNorm.titulo;

    const artist = document.createElement('p');
    artist.className = 'font-mono text-secondary small mb-2 text-truncate';
    artist.textContent = itemNorm.artista;

    const footer = document.createElement('div');
    footer.className =
      'd-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 border-top border-secondary-subtle';

    const rateBtn = document.createElement('button');
    rateBtn.type = 'button';
    rateBtn.className = 'btn btn-sm btn-sonora-primary font-mono py-1 px-2';
    rateBtn.style.fontSize = '0.7rem';
    rateBtn.textContent = '★ Avaliar';
    rateBtn.addEventListener('click', () => abrirModalAvaliacao(itemNorm));

    const libBtn = document.createElement('button');
    libBtn.type = 'button';
    libBtn.className = 'btn btn-sm btn-sonora-pill font-mono py-1 px-2';
    libBtn.style.fontSize = '0.7rem';
    libBtn.textContent = '+ Biblioteca';
    libBtn.addEventListener('click', () => salvarSemAvaliacao(itemNorm));

    const spotifyLink = document.createElement('a');
    spotifyLink.className = 'spotify-attribution-pill';
    spotifyLink.href = itemNorm.spotifyUrl;
    spotifyLink.target = '_blank';
    spotifyLink.rel = 'noopener noreferrer';
    spotifyLink.textContent = 'Spotify ↗';

    footer.append(rateBtn, libBtn, spotifyLink);
    body.append(title, artist, footer);
    card.append(frame, body);
    col.appendChild(card);
    return col;
  }

  async function executarBuscaSpotify(rawQuery) {
    const query = (rawQuery || '').trim();
    if (!query) return;

    const feedbackArea = document.getElementById('spotifyFeedbackArea');
    const resultsSection = document.getElementById('spotifyResultsSection');
    const queryLabel = document.getElementById('spotifySearchQueryLabel');
    const tracksGrid = document.getElementById('spotifyTracksGrid');
    const albumsGrid = document.getElementById('spotifyAlbumsGrid');

    if (!getUsuarioAtivo()) {
      showGlobalAlert(
        'Faça login ou crie uma conta no Sonora FM antes de conectar e buscar no Spotify.',
        'warning',
        'spotifyFeedbackArea'
      );
      return;
    }

    if (!SonoraSpotify.isAuthenticated()) {
      showGlobalAlert(
        `Conecte sua conta Spotify para buscar "${query}" em tempo real.`,
        'warning',
        'spotifyFeedbackArea'
      );
      return;
    }

    if (feedbackArea) {
      feedbackArea.innerHTML =
        '<div class="font-mono small text-secondary mb-3">Buscando músicas e álbuns na Spotify Web API...</div>';
    }

    try {
      const data = await SonoraSpotify.searchCatalog(query, 'track,album', 8);
      const tracks = (data.tracks && data.tracks.items) || [];
      const albums = (data.albums && data.albums.items) || [];

      if (feedbackArea) feedbackArea.textContent = '';
      if (queryLabel) {
        queryLabel.textContent = `"${query}" (${tracks.length} faixas • ${albums.length} álbuns)`;
      }

      if (tracksGrid) {
        tracksGrid.textContent = '';
        tracks.forEach((t) =>
          tracksGrid.appendChild(buildTrackCardElement(normalizarItemSpotify(t, 'track')))
        );
      }

      if (albumsGrid) {
        albumsGrid.textContent = '';
        albums.forEach((a) =>
          albumsGrid.appendChild(buildAlbumCardElement(normalizarItemSpotify(a, 'album')))
        );
      }

      if (resultsSection) resultsSection.classList.remove('d-none');
    } catch (err) {
      showGlobalAlert(err.message, 'danger', 'spotifyFeedbackArea');
    }
  }

  if (searchForm) {
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      executarBuscaSpotify(searchInput.value);
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      clearTimeout(debounceTimer);
      const val = searchInput.value.trim();
      if (val.length >= 3 && SonoraSpotify.isAuthenticated()) {
        debounceTimer = setTimeout(() => executarBuscaSpotify(val), 450);
      }
    });
  }

  genreButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      genreButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const genre = btn.textContent.trim();
      if (searchInput) searchInput.value = genre;
      executarBuscaSpotify(genre);
    });
  });

  window.addEventListener('sonora:ready', carregarRecomendacoesPersonalizadas);
  window.addEventListener('sonora:spotify-changed', carregarRecomendacoesPersonalizadas);
});
