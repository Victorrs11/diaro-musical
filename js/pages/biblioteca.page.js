/**
 * Sonora FM - Controlador da página Perfil & Biblioteca (biblioteca.html)
 * Exibe os dados da conta ativa e todos os itens salvos na biblioteca (com e sem nota).
 */

import {
  atualizarItemBiblioteca,
  listarItens,
  removerItemBiblioteca
} from '../service/api.service.js';
import { carregarPerfilLocal } from '../service/storage.service.js';
import { exibirAvisoGlobal } from '../main.js';

document.addEventListener('DOMContentLoaded', () => {
  const $ = window.jQuery;
  const gradeBiblioteca = document.getElementById('gradeBiblioteca');
  const areaAvisos = document.getElementById('avisoBiblioteca');

  let itensBiblioteca = [];
  let filtroAtual = 'all';

  function atualizarCabecalhoPerfil(perfilSpotify = null) {
    const usuario = carregarPerfilLocal();
    const nomeEl = document.getElementById('perfilNome');
    const emailEl = document.getElementById('perfilEmail');
    const bioEl = document.getElementById('perfilBio');
    const seloPlataforma = document.getElementById('perfilPlataforma');
    const dataCadastroEl = document.getElementById('perfilDataCadastro');
    const fotoEl = document.getElementById('perfilFoto');
    const linkSpotifyEl = document.getElementById('perfilLinkSpotify');
    const btnNovaConta = document.getElementById('btnNovaContaPerfil');

    if (btnNovaConta) {
      btnNovaConta.classList.toggle('d-none', Boolean(usuario));
    }

    if (usuario) {
      if (nomeEl) nomeEl.textContent = usuario.nome;
      if (emailEl) emailEl.textContent = `// ${usuario.email}`;
      if (seloPlataforma) seloPlataforma.textContent = usuario.plataforma || 'Spotify';
      if (bioEl) {
        bioEl.textContent = `Conta ativa no Sonora FM sincronizada com ${usuario.plataforma || 'Spotify'}.`;
      }
      if (dataCadastroEl && usuario.criadoEm) {
        const data = new Date(usuario.criadoEm);
        dataCadastroEl.textContent = `Membro desde ${data.toLocaleDateString('pt-BR')}`;
      }
    } else {
      if (nomeEl) nomeEl.textContent = 'Visitante';
      if (emailEl) emailEl.textContent = '// Sem conta ativa';
      if (bioEl) {
        bioEl.textContent =
          'Crie sua conta do zero na página de Cadastro para montar sua biblioteca pessoal.';
      }
    }

    if (perfilSpotify) {
      const urlFoto =
        Array.isArray(perfilSpotify.images) && perfilSpotify.images.length > 0
          ? perfilSpotify.images[0].url
          : null;
      if (fotoEl && urlFoto) {
        fotoEl.src = urlFoto;
        fotoEl.removeAttribute('srcset');
      }
      if (linkSpotifyEl && perfilSpotify.external_urls && perfilSpotify.external_urls.spotify) {
        linkSpotifyEl.href = perfilSpotify.external_urls.spotify;
        linkSpotifyEl.classList.remove('d-none');
      }
    }
  }

  function atualizarMetricas() {
    const totalEl = document.getElementById('statTotalItens');
    const avaliadosEl = document.getElementById('statTotalAvaliados');
    const mediaEl = document.getElementById('statMediaNotas');
    const artistaEl = document.getElementById('statArtistaPrincipal');

    const avaliados = itensBiblioteca.filter((i) => Boolean(i.avaliado));
    const somaNotas = avaliados.reduce((acc, i) => acc + (Number(i.nota) || 0), 0);
    const media = avaliados.length > 0 ? (somaNotas / avaliados.length).toFixed(1) : '0.0';

    const contagemArtistas = {};
    itensBiblioteca.forEach((item) => {
      const artistaPrincipal = (item.artista || '').split(',')[0].trim();
      if (artistaPrincipal) {
        contagemArtistas[artistaPrincipal] = (contagemArtistas[artistaPrincipal] || 0) + 1;
      }
    });
    const artistaMaisSalvo =
      Object.entries(contagemArtistas).sort((a, b) => b[1] - a[1])[0]?.[0] || '--';

    if (totalEl) totalEl.textContent = String(itensBiblioteca.length);
    if (avaliadosEl) avaliadosEl.textContent = String(avaliados.length);
    if (mediaEl) mediaEl.textContent = `${media}★`;
    if (artistaEl) artistaEl.textContent = artistaMaisSalvo;
  }

  function renderizarBiblioteca() {
    if (!$ || !gradeBiblioteca) return;
    const $grade = $(gradeBiblioteca);
    $grade.empty();

    const filtrados = itensBiblioteca.filter((item) => {
      if (filtroAtual === 'rated') return Boolean(item.avaliado);
      if (filtroAtual === 'unrated') return !item.avaliado;
      return true;
    });

    if (filtrados.length === 0) {
      $grade.append(
        $('<div>')
          .addClass('col-12')
          .append(
            $('<article>')
              .addClass('card-sonora text-center py-5 font-mono')
              .append($('<h4>').addClass('font-title text-white mb-2').text('Biblioteca vazia'))
              .append(
                $('<p>')
                  .addClass('text-secondary small mb-3')
                  .text('Busque músicas e álbuns na aba Descoberta para salvar na sua biblioteca.')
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
      const coluna = $('<div>').addClass('col-12 col-sm-6 col-lg-3');
      const cartao = $('<article>').addClass(
        'card-sonora h-100 d-flex flex-column justify-content-between'
      );

      const moldura = $('<figure>').addClass('album-cover-frame');
      const imagem = $('<img>')
        .attr('src', item.capaUrl || 'assets/img/album-neon-horizons-400w.webp')
        .attr('alt', `Capa de ${item.titulo}`);

      const seloTipo = $('<span>')
        .addClass(
          'position-absolute top-0 start-0 m-2 badge bg-dark bg-opacity-75 text-primary border border-primary font-mono'
        )
        .css('font-size', '0.625rem')
        .text(item.tipo === 'album' ? 'ÁLBUM' : 'FAIXA');

      const seloNota = $('<span>')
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

      moldura.append(imagem, seloTipo, seloNota);

      const corpo = $('<section>');
      const titulo = $('<h4>')
        .addClass('font-title fs-6 text-white mb-1 text-truncate')
        .text(item.titulo)
        .attr('title', item.titulo);
      const artista = $('<p>')
        .addClass('font-mono text-secondary small mb-2 text-truncate')
        .text(item.artista)
        .attr('title', item.artista);

      const acoes = $('<footer>').addClass(
        'd-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 border-top border-secondary-subtle'
      );

      if (!item.avaliado) {
        const botaoAvaliar = $('<button>')
          .attr('type', 'button')
          .addClass('btn btn-sm btn-sonora-primary font-mono py-1 px-2')
          .css('font-size', '0.7rem')
          .text('★ Avaliar')
          .on('click', () => abrirModalAvaliacaoRapida(item));
        acoes.append(botaoAvaliar);
      } else {
        acoes.append($('<span>').addClass('badge-synth').text('AVALIADO'));
      }

      const botoesDireita = $('<div>').addClass('d-flex align-items-center gap-1 ms-auto');
      if (item.spotifyUrl) {
        botoesDireita.append(
          $('<a>')
            .addClass('spotify-attribution-pill')
            .attr('href', item.spotifyUrl)
            .attr('target', '_blank')
            .attr('rel', 'noopener noreferrer')
            .text('Spotify ↗')
        );
      }
      botoesDireita.append(
        $('<button>')
          .attr('type', 'button')
          .addClass('btn btn-sm btn-outline-secondary py-0 px-1')
          .attr('title', 'Remover da biblioteca')
          .html('<span class="material-symbols-outlined fs-6">delete</span>')
          .on('click', async () => {
            try {
              await removerItemBiblioteca(item.id);
              await carregarBiblioteca();
            } catch (erro) {
              exibirAvisoGlobal(erro.message, 'danger', 'avisoBiblioteca');
            }
          })
      );

      acoes.append(botoesDireita);
      corpo.append(titulo, artista, acoes);
      cartao.append(moldura, corpo);
      coluna.append(cartao);

      coluna.hide().appendTo($grade).fadeIn(220);
    });
  }

  function abrirModalAvaliacaoRapida(item) {
    const modalEl = document.getElementById('modalAvaliacaoRapida');
    const campoId = document.getElementById('rapidaIdItem');
    const tituloItem = document.getElementById('rapidaTituloItem');

    if (!modalEl || !campoId || !tituloItem) return;
    campoId.value = item.id;
    tituloItem.textContent = `${item.titulo} — ${item.artista}`;

    if (window.bootstrap && bootstrap.Modal) {
      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    }
  }

  const formRapido = document.getElementById('formAvaliacaoRapida');
  if (formRapido) {
    formRapido.addEventListener('submit', async (evento) => {
      evento.preventDefault();
      const id = document.getElementById('rapidaIdItem').value;
      const nota = Number(document.getElementById('rapidaNota').value);
      const favorita = document.getElementById('rapidaFavorita').checked;
      const comentario = document.getElementById('rapidaComentario').value.trim();

      try {
        await atualizarItemBiblioteca(id, {
          nota,
          favorita,
          comentario,
          avaliado: true
        });
        const modalEl = document.getElementById('modalAvaliacaoRapida');
        const instancia = window.bootstrap && bootstrap.Modal.getInstance(modalEl);
        if (instancia) instancia.hide();
        formRapido.reset();
        exibirAvisoGlobal(
          'Avaliação salva! Agora este item também aparece em Músicas Avaliadas.',
          'success',
          'avisoBiblioteca'
        );
        await carregarBiblioteca();
      } catch (erro) {
        exibirAvisoGlobal(erro.message, 'danger', 'avisoBiblioteca');
      }
    });
  }

  async function carregarBiblioteca() {
    const usuario = carregarPerfilLocal();
    if (!usuario) {
      itensBiblioteca = [];
      atualizarMetricas();
      renderizarBiblioteca();
      if (areaAvisos) {
        exibirAvisoGlobal(
          'Crie sua conta em Cadastro para salvar músicas na sua biblioteca pessoal.',
          'warning',
          'avisoBiblioteca'
        );
      }
      return;
    }

    try {
      itensBiblioteca = await listarItens(usuario.email);
      if (areaAvisos) areaAvisos.textContent = '';
      atualizarMetricas();
      renderizarBiblioteca();
    } catch (erro) {
      itensBiblioteca = [];
      atualizarMetricas();
      renderizarBiblioteca();
      exibirAvisoGlobal(erro.message, 'danger', 'avisoBiblioteca');
    }
  }

  if ($) {
    $('[data-filtro-biblioteca]').on('click', function () {
      $('[data-filtro-biblioteca]').removeClass('active');
      $(this).addClass('active');
      filtroAtual = $(this).attr('data-filtro-biblioteca');
      renderizarBiblioteca();
    });
  }

  window.addEventListener('sonora:pronto', (evento) => {
    atualizarCabecalhoPerfil(evento.detail && evento.detail.perfilSpotify);
  });

  atualizarCabecalhoPerfil();
  carregarBiblioteca();
});
