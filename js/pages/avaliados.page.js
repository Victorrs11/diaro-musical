/**
 * Sonora FM - Controlador da página Músicas Avaliadas (index.html)
 * Exibe apenas músicas e álbuns avaliados (avaliado === true), com filtros salvos em Web Storage.
 */

import { listarItens, removerItemBiblioteca } from '../service/api.service.js';
import {
  carregarPerfilLocal,
  carregarPreferencias,
  salvarPreferencias
} from '../service/storage.service.js';

document.addEventListener('DOMContentLoaded', () => {
  const $ = window.jQuery;
  const listaAvaliados = document.getElementById('listaFaixasAvaliadas');
  const areaAvisos = document.getElementById('avisoFaixasAvaliadas');
  const seloTotal = document.getElementById('contadorAvaliadas');

  let itensAvaliados = [];
  let filtroAtual = carregarPreferencias().filtroAtivo || 'all';

  function exibirAviso(mensagem, tipo = 'info') {
    if (!areaAvisos) return;
    areaAvisos.textContent = '';
    if (!mensagem) return;

    const alerta = document.createElement('div');
    alerta.className = `alert alert-${tipo} font-mono small mb-4`;
    alerta.textContent = mensagem;
    areaAvisos.appendChild(alerta);
  }

  function renderizarLista() {
    const filtrados = itensAvaliados.filter((item) => {
      if (filtroAtual === '5.0') return Number(item.nota) === 5;
      if (filtroAtual === '4.0+') return Number(item.nota) >= 4;
      if (filtroAtual === 'fav') return Boolean(item.favorita);
      return true;
    });

    if (seloTotal) {
      seloTotal.textContent = `${itensAvaliados.length} AVALIADAS`;
    }

    if (!$ || !listaAvaliados) return;
    const $lista = $(listaAvaliados);
    $lista.empty();

    if (filtrados.length === 0) {
      const vazio = $('<div>')
        .addClass('col-12')
        .append(
          $('<article>')
            .addClass('card-sonora text-center py-5 font-mono')
            .append(
              $('<h3>').addClass('font-title text-white mb-2').text('Nenhuma música avaliada ainda')
            )
            .append(
              $('<p>')
                .addClass('text-secondary small mb-3')
                .text(
                  'Clique em "Nova Avaliação" para buscar uma música ou álbum no Spotify e registrar sua nota.'
                )
            )
            .append(
              $('<a>')
                .addClass('btn btn-sm btn-sonora-primary')
                .attr('href', 'descoberta.html')
                .text('Ir para Descoberta')
            )
        );
      $lista.append(vazio);
      return;
    }

    filtrados.forEach((item) => {
      const coluna = $('<div>').addClass('col-12 col-md-6 col-lg-4');
      const cartao = $('<article>').addClass(
        'card-sonora h-100 d-flex flex-column justify-content-between'
      );

      const cabecalho = $('<header>').addClass(
        'd-flex align-items-start justify-content-between gap-3 mb-3'
      );
      const blocoInfo = $('<div>').addClass('d-flex align-items-center gap-3 min-w-0');

      const capa = $('<img>')
        .addClass('spotify-track-cover')
        .attr('src', item.capaUrl || 'assets/img/album-neon-horizons-400w.webp')
        .attr('alt', `Capa de ${item.titulo}`);

      const textos = $('<div>').addClass('min-w-0');
      const titulo = $('<h3>')
        .addClass('font-title fs-5 text-white mb-0 text-truncate')
        .text(item.titulo)
        .attr('title', item.titulo);
      const artista = $('<p>')
        .addClass('font-mono text-secondary small mb-0 text-truncate')
        .text(`${item.artista} // ${item.duracao || '--:--'}`);

      textos.append(titulo, artista);
      blocoInfo.append(capa, textos);

      const botaoRemover = $('<button>')
        .attr('type', 'button')
        .addClass('btn btn-sm btn-outline-secondary border-secondary-subtle text-secondary')
        .attr('title', 'Remover da biblioteca')
        .html('<span class="material-symbols-outlined fs-6">delete</span>')
        .on('click', async () => {
          try {
            await removerItemBiblioteca(item.id);
            await carregarAvaliados();
          } catch (erro) {
            exibirAviso(erro.message, 'danger');
          }
        });

      cabecalho.append(blocoInfo, botaoRemover);
      cartao.append(cabecalho);

      if (item.comentario) {
        cartao.append(
          $('<p>').addClass('font-mono text-secondary small mb-3').text(`"${item.comentario}"`)
        );
      }

      const rodape = $('<footer>').addClass(
        'd-flex align-items-center justify-content-between gap-2 pt-3 border-top border-secondary-subtle'
      );
      const esquerda = $('<div>').addClass('d-flex align-items-center gap-2');
      esquerda.append(
        $('<span>')
          .addClass('badge-synth')
          .text(item.dataEscuta || (item.tipo === 'album' ? 'ÁLBUM' : 'MÚSICA'))
      );

      if (item.favorita) {
        esquerda.append(
          $('<span>').addClass('material-symbols-outlined fill text-danger fs-6').text('favorite')
        );
      }

      const direita = $('<div>').addClass('d-flex align-items-center gap-2');
      direita.append(
        $('<span>')
          .addClass('rating-star-yellow')
          .append($('<span>').addClass('material-symbols-outlined fill fs-6').text('star'))
          .append($('<span>').text(Number(item.nota).toFixed(1)))
      );

      if (item.spotifyUrl) {
        direita.append(
          $('<a>')
            .addClass('spotify-attribution-pill')
            .attr('href', item.spotifyUrl)
            .attr('target', '_blank')
            .attr('rel', 'noopener noreferrer')
            .text('Spotify ↗')
        );
      }

      rodape.append(esquerda, direita);
      cartao.append(rodape);
      coluna.append(cartao);

      // ID 20: Animação jQuery ao inserir os cards
      coluna.hide().appendTo($lista).fadeIn(220);
    });
  }

  async function carregarAvaliados() {
    const usuario = carregarPerfilLocal();
    if (!usuario) {
      itensAvaliados = [];
      exibirAviso(
        'Nenhuma conta ativa no momento. Crie uma conta em Cadastro ou faça Login para salvar e ver suas músicas avaliadas.',
        'warning'
      );
      renderizarLista();
      return;
    }

    try {
      const todos = await listarItens(usuario.email);
      itensAvaliados = todos.filter((item) => Boolean(item.avaliado));
      exibirAviso('');
      renderizarLista();
    } catch (erro) {
      itensAvaliados = [];
      exibirAviso(erro.message, 'danger');
      renderizarLista();
    }
  }

  // ID 14 e ID 20: Filtros com jQuery persistidos no localStorage
  if ($) {
    $('[data-filtro]').each(function () {
      const valor = $(this).attr('data-filtro');
      $(this).toggleClass('active', valor === filtroAtual);
    });

    $('[data-filtro]').on('click', function (evento) {
      evento.preventDefault();
      $('[data-filtro]').removeClass('active');
      $(this).addClass('active');
      filtroAtual = $(this).attr('data-filtro');
      salvarPreferencias({ filtroAtivo: filtroAtual });
      renderizarLista();
    });
  }

  carregarAvaliados();
});
