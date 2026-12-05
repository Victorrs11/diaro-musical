/**
 * Sonora FM - Controlador da página Descoberta (descoberta.html)
 * Busca músicas e álbuns reais no Spotify e molda as recomendações ao histórico do usuário.
 */

import { ItemBiblioteca } from '../model/avaliacao.model.js';
import { listarItens, salvarItemBiblioteca } from '../service/api.service.js';
import { SpotifyService } from '../service/spotify.service.js';
import { carregarPerfilLocal } from '../service/storage.service.js';
import { escolherMelhorCapa, exibirAvisoGlobal } from '../main.js';
import { REGEX_DATA, validarComRegex } from '../util/validators.util.js';

document.addEventListener('DOMContentLoaded', () => {
  const $ = window.jQuery;
  const campoBusca = document.getElementById('campoBuscaDescoberta');
  const formBusca = document.getElementById('formBuscaDescoberta');
  const botoesGenero = document.querySelectorAll('.sonora-genre-grid button');
  const formAvaliacao = document.getElementById('formAvaliacaoDescoberta');
  const campoDataEscuta = document.getElementById('descobertaDataEscuta');

  let itemSelecionado = null;
  let temporizadorBusca = null;

  // ID 21: jQuery Mask Plugin no campo de data
  if ($ && $.fn && $.fn.mask && campoDataEscuta) {
    $('#descobertaDataEscuta').mask('00/00/0000');
  }

  if (campoDataEscuta) {
    campoDataEscuta.addEventListener('input', () => {
      validarComRegex(
        campoDataEscuta,
        REGEX_DATA,
        'Informe uma data válida no formato DD/MM/AAAA.'
      );
    });
  }

  function calcularPerfilRecomendacao(itensUsuario) {
    const urisSalvas = new Set(itensUsuario.map((i) => i.spotifyUri).filter(Boolean));

    if (itensUsuario.length === 0) {
      return {
        termo: 'synthwave',
        motivo:
          'Recomendações iniciais do Spotify. Avalie músicas para moldar esta lista ao seu gosto!',
        urisSalvas
      };
    }

    const pesosArtistas = new Map();
    itensUsuario.forEach((item, indice) => {
      const pesoNota = item.avaliado ? Number(item.nota) : 3;
      const pesoRecente = indice >= itensUsuario.length - 3 ? 1.5 : 1;
      const pesoTotal = pesoNota * pesoRecente;

      const artistaPrincipal = (item.artista || '').split(',')[0].trim();
      if (artistaPrincipal) {
        pesosArtistas.set(artistaPrincipal, (pesosArtistas.get(artistaPrincipal) || 0) + pesoTotal);
      }
    });

    const artistaFavorito = [...pesosArtistas.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];

    if (artistaFavorito) {
      return {
        termo: `artist:"${artistaFavorito}"`,
        motivo: `Moldado para você: inspirado em ${artistaFavorito} da sua biblioteca.`,
        urisSalvas
      };
    }

    return {
      termo: 'synthwave',
      motivo: 'Recomendações do catálogo Spotify.',
      urisSalvas
    };
  }

  async function carregarRecomendacoes() {
    const caixaDestaque = document.getElementById('destaqueDescoberta');
    const gradeRecs = document.getElementById('gradeRecomendacoes');
    const textoMotivo = document.getElementById('motivoRecomendacoes');
    const usuario = carregarPerfilLocal();

    if (!usuario) {
      if (textoMotivo) {
        textoMotivo.textContent =
          'Faça login ou crie sua conta no Sonora FM para conectar o Spotify e receber recomendações.';
      }
      if (caixaDestaque) {
        caixaDestaque.innerHTML = `
          <section class="text-center p-4">
            <p class="font-mono text-secondary small mb-3">Entre ou crie uma conta no Sonora FM primeiro para poder conectar o Spotify.</p>
            <a href="login.html" class="btn btn-sonora-primary btn-sm me-2">Entrar</a>
            <a href="cadastro.html" class="btn btn-outline-secondary btn-sm">Criar conta</a>
          </section>
        `;
      }
      if (gradeRecs) gradeRecs.textContent = '';
      return;
    }

    if (!SpotifyService.estaConectado()) {
      if (textoMotivo) {
        textoMotivo.textContent =
          'Conecte sua conta Spotify para gerar recomendações reais em tempo real.';
      }
      if (caixaDestaque) {
        caixaDestaque.innerHTML = `
          <section class="text-center p-4">
            <p class="font-mono text-secondary small mb-3">Conecte sua conta Spotify para exibir músicas reais e recomendações personalizadas.</p>
            <button type="button" data-conectar-spotify class="btn btn-sonora-primary btn-sm">Conectar Spotify</button>
          </section>
        `;
        caixaDestaque.querySelector('[data-conectar-spotify]')?.addEventListener('click', () => {
          SpotifyService.iniciarLogin(window.location.href);
        });
      }
      if (gradeRecs) gradeRecs.textContent = '';
      return;
    }

    let itensUsuario;
    try {
      itensUsuario = await listarItens(usuario.email);
    } catch {
      itensUsuario = [];
    }

    const { termo, motivo, urisSalvas } = calcularPerfilRecomendacao(itensUsuario);
    if (textoMotivo) textoMotivo.textContent = motivo;

    try {
      const dados = await SpotifyService.buscarCatalogo(termo, 'track', 10);
      const faixas = (dados && dados.tracks && dados.tracks.items) || [];
      const novas = faixas.filter((f) => !urisSalvas.has(f.uri));
      const listaFinal = novas.length > 0 ? novas : faixas;

      if (listaFinal.length === 0) {
        if (caixaDestaque) caixaDestaque.textContent = 'Nenhuma recomendação encontrada agora.';
        if (gradeRecs) gradeRecs.textContent = '';
        return;
      }

      renderizarDestaque(listaFinal[0], motivo);
      renderizarGradeRecomendacoes(listaFinal.slice(1, 7));
    } catch (erro) {
      exibirAvisoGlobal(erro.message, 'danger', 'areaFeedbackSpotify');
    }
  }

  function renderizarDestaque(faixa, motivo) {
    const caixa = document.getElementById('destaqueDescoberta');
    if (!caixa || !faixa) return;

    const capaUrl = escolherMelhorCapa(faixa.album && faixa.album.images);
    const nomesArtistas = (faixa.artists || []).map((a) => a.name).join(', ');
    const nomeAlbum = faixa.album ? faixa.album.name : 'Single';
    const urlSpotify =
      (faixa.external_urls && faixa.external_urls.spotify) || 'https://open.spotify.com';

    caixa.textContent = '';

    const moldura = document.createElement('figure');
    moldura.className = 'discovery-art-box mb-0';
    const img = document.createElement('img');
    img.src = capaUrl;
    img.alt = `Capa de ${faixa.name}`;
    const selo = document.createElement('span');
    selo.className =
      'position-absolute top-0 start-0 m-2 badge bg-dark bg-opacity-75 text-primary border border-primary font-mono';
    selo.style.fontSize = '0.625rem';
    selo.textContent = 'SPOTIFY PICK';
    moldura.append(img, selo);

    const colunaTexto = document.createElement('section');
    const pMotivo = document.createElement('p');
    pMotivo.className = 'font-mono text-warning small mb-1';
    pMotivo.textContent = motivo;

    const titulo = document.createElement('h3');
    titulo.className = 'font-title sonora-hero-title text-white fw-bold mb-1';
    titulo.textContent = faixa.name;

    const sub = document.createElement('p');
    sub.className = 'font-mono text-secondary sonora-lead-text mb-3';
    sub.textContent = `${nomesArtistas} // Álbum: ${nomeAlbum} (${SpotifyService.formatarDuracao(faixa.duration_ms)})`;

    const botoes = document.createElement('nav');
    botoes.className = 'd-flex flex-wrap align-items-center gap-2';

    const btnAvaliar = document.createElement('button');
    btnAvaliar.type = 'button';
    btnAvaliar.className = 'btn btn-sonora-primary btn-sm';
    btnAvaliar.textContent = '★ Avaliar e Salvar';
    btnAvaliar.addEventListener('click', () => abrirModalAvaliacao(normalizarItem(faixa, 'track')));

    const btnBiblioteca = document.createElement('button');
    btnBiblioteca.type = 'button';
    btnBiblioteca.className = 'btn btn-sonora-pill btn-sm';
    btnBiblioteca.textContent = '+ Salvar na Biblioteca';
    btnBiblioteca.addEventListener('click', () =>
      salvarSemAvaliacao(normalizarItem(faixa, 'track'))
    );

    const linkAbrir = document.createElement('a');
    linkAbrir.href = urlSpotify;
    linkAbrir.target = '_blank';
    linkAbrir.rel = 'noopener noreferrer';
    linkAbrir.className = 'spotify-attribution-pill';
    linkAbrir.textContent = 'Ouvir no Spotify ↗';

    botoes.append(btnAvaliar, btnBiblioteca, linkAbrir);
    colunaTexto.append(pMotivo, titulo, sub, botoes);
    caixa.append(moldura, colunaTexto);
  }

  function renderizarGradeRecomendacoes(faixas) {
    const grade = document.getElementById('gradeRecomendacoes');
    if (!grade || !$) return;

    const $grade = $(grade);
    $grade.empty();

    faixas.forEach((faixa) => {
      const card = criarCardMusica(normalizarItem(faixa, 'track'));
      $(card).hide().appendTo($grade).fadeIn(220);
    });
  }

  function normalizarItem(bruto, tipo) {
    if (tipo === 'album') {
      return {
        tipo: 'album',
        spotifyUri: bruto.uri,
        titulo: bruto.name,
        artista: (bruto.artists || []).map((a) => a.name).join(', '),
        albumNome: bruto.name,
        capaUrl: escolherMelhorCapa(bruto.images),
        duracao: `${bruto.total_tracks || '?'} faixas`,
        anoLancamento: bruto.release_date ? bruto.release_date.slice(0, 4) : 'ÁLBUM',
        spotifyUrl:
          (bruto.external_urls && bruto.external_urls.spotify) || 'https://open.spotify.com'
      };
    }

    return {
      tipo: 'track',
      spotifyUri: bruto.uri,
      titulo: bruto.name,
      artista: (bruto.artists || []).map((a) => a.name).join(', '),
      albumNome: bruto.album ? bruto.album.name : 'Single',
      capaUrl: escolherMelhorCapa(bruto.album && bruto.album.images),
      duracao: SpotifyService.formatarDuracao(bruto.duration_ms),
      spotifyUrl: (bruto.external_urls && bruto.external_urls.spotify) || 'https://open.spotify.com'
    };
  }

  async function salvarSemAvaliacao(itemNorm) {
    const usuario = carregarPerfilLocal();
    if (!usuario) {
      exibirAvisoGlobal(
        'Crie uma conta na página Cadastro para salvar músicas na sua biblioteca.',
        'warning',
        'areaFeedbackSpotify'
      );
      return;
    }

    const novoItem = new ItemBiblioteca({
      usuarioEmail: usuario.email,
      ...itemNorm,
      avaliado: false,
      nota: null
    });

    try {
      await salvarItemBiblioteca(novoItem);
      if (SpotifyService.estaConectado() && itemNorm.spotifyUri) {
        try {
          await SpotifyService.salvarNaBiblioteca(itemNorm.spotifyUri);
        } catch {
          // Segue mesmo se a escrita no Spotify falhar
        }
      }
      exibirAvisoGlobal(
        `"${itemNorm.titulo}" salva na Biblioteca (sem avaliação — aparece apenas na Biblioteca).`,
        'success',
        'areaFeedbackSpotify'
      );
      await carregarRecomendacoes();
    } catch (erro) {
      exibirAvisoGlobal(erro.message, 'danger', 'areaFeedbackSpotify');
    }
  }

  function abrirModalAvaliacao(itemNorm) {
    const usuario = carregarPerfilLocal();
    if (!usuario) {
      exibirAvisoGlobal(
        'Crie uma conta na página Cadastro antes de avaliar músicas.',
        'warning',
        'areaFeedbackSpotify'
      );
      return;
    }

    itemSelecionado = itemNorm;
    const label = document.getElementById('descobertaTituloItem');
    if (label) label.textContent = `${itemNorm.titulo} — ${itemNorm.artista}`;

    const modalEl = document.getElementById('modalAvaliacaoDescoberta');
    if (modalEl && window.bootstrap && bootstrap.Modal) {
      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    }
  }

  if (formAvaliacao) {
    formAvaliacao.addEventListener('submit', async (evento) => {
      evento.preventDefault();
      evento.stopPropagation();

      const usuario = carregarPerfilLocal();
      if (!usuario || !itemSelecionado) return;

      const dataValida = validarComRegex(
        campoDataEscuta,
        REGEX_DATA,
        'Informe uma data válida no formato DD/MM/AAAA.'
      );
      formAvaliacao.classList.add('was-validated');
      if (!dataValida || !formAvaliacao.checkValidity()) return;

      const nota = Number(document.getElementById('descobertaNota').value);
      const dataEscuta = campoDataEscuta ? campoDataEscuta.value.trim() : '';
      const favorita = document.getElementById('descobertaFavorita').checked;
      const comentario = document.getElementById('descobertaComentario').value.trim();

      const novoItem = new ItemBiblioteca({
        usuarioEmail: usuario.email,
        ...itemSelecionado,
        genero: 'SPOTIFY',
        nota,
        dataEscuta,
        favorita,
        comentario,
        avaliado: true
      });

      try {
        await salvarItemBiblioteca(novoItem);
        if (SpotifyService.estaConectado() && itemSelecionado.spotifyUri) {
          try {
            await SpotifyService.salvarNaBiblioteca(itemSelecionado.spotifyUri);
          } catch {
            // Segue mesmo se a escrita no Spotify falhar
          }
        }

        const modalEl = document.getElementById('modalAvaliacaoDescoberta');
        const instancia = window.bootstrap && bootstrap.Modal.getInstance(modalEl);
        if (instancia) instancia.hide();
        formAvaliacao.reset();
        formAvaliacao.classList.remove('was-validated');

        exibirAvisoGlobal(
          `"${novoItem.titulo}" avaliada e salva na Biblioteca! Suas recomendações foram atualizadas.`,
          'success',
          'areaFeedbackSpotify'
        );
        await carregarRecomendacoes();
      } catch (erro) {
        exibirAvisoGlobal(erro.message, 'danger', 'areaFeedbackSpotify');
      }
    });
  }

  function criarCardMusica(itemNorm) {
    const coluna = document.createElement('div');
    coluna.className = 'col-12 col-md-6 col-lg-4';

    const cartao = document.createElement('article');
    cartao.className = 'card-sonora h-100 d-flex flex-column justify-content-between';

    const cabecalho = document.createElement('header');
    cabecalho.className = 'd-flex align-items-start gap-3 mb-3';

    const capa = document.createElement('img');
    capa.className = 'spotify-track-cover';
    capa.src = itemNorm.capaUrl;
    capa.alt = `Capa de ${itemNorm.titulo}`;
    capa.loading = 'lazy';

    const info = document.createElement('div');
    info.className = 'min-w-0 flex-grow-1';

    const titulo = document.createElement('h4');
    titulo.className = 'font-title fs-6 text-white mb-1 text-truncate';
    titulo.textContent = itemNorm.titulo;
    titulo.title = itemNorm.titulo;

    const artista = document.createElement('p');
    artista.className = 'font-mono text-primary small mb-1 text-truncate';
    artista.textContent = itemNorm.artista;

    const detalhes = document.createElement('p');
    detalhes.className = 'font-mono text-secondary mb-0 text-truncate';
    detalhes.style.fontSize = '0.72rem';
    detalhes.textContent = `${itemNorm.albumNome} • ${itemNorm.duracao}`;

    info.append(titulo, artista, detalhes);
    cabecalho.append(capa, info);

    const rodape = document.createElement('footer');
    rodape.className =
      'd-flex flex-wrap align-items-center justify-content-between gap-2 pt-3 border-top border-secondary-subtle';

    const grupoBotoes = document.createElement('div');
    grupoBotoes.className = 'd-flex align-items-center gap-1';

    const btnAvaliar = document.createElement('button');
    btnAvaliar.type = 'button';
    btnAvaliar.className = 'btn btn-sm btn-sonora-primary font-mono py-1 px-2';
    btnAvaliar.style.fontSize = '0.7rem';
    btnAvaliar.textContent = '★ Avaliar';
    btnAvaliar.addEventListener('click', () => abrirModalAvaliacao(itemNorm));

    const btnBib = document.createElement('button');
    btnBib.type = 'button';
    btnBib.className = 'btn btn-sm btn-sonora-pill font-mono py-1 px-2';
    btnBib.style.fontSize = '0.7rem';
    btnBib.textContent = '+ Biblioteca';
    btnBib.addEventListener('click', () => salvarSemAvaliacao(itemNorm));

    grupoBotoes.append(btnAvaliar, btnBib);

    const linkSpotify = document.createElement('a');
    linkSpotify.className = 'spotify-attribution-pill';
    linkSpotify.href = itemNorm.spotifyUrl;
    linkSpotify.target = '_blank';
    linkSpotify.rel = 'noopener noreferrer';
    linkSpotify.textContent = 'Spotify ↗';

    rodape.append(grupoBotoes, linkSpotify);
    cartao.append(cabecalho, rodape);
    coluna.appendChild(cartao);
    return coluna;
  }

  function criarCardAlbum(itemNorm) {
    const coluna = document.createElement('div');
    coluna.className = 'col-12 col-sm-6 col-lg-3';

    const cartao = document.createElement('article');
    cartao.className = 'card-sonora h-100 d-flex flex-column justify-content-between';

    const moldura = document.createElement('figure');
    moldura.className = 'album-cover-frame';

    const capa = document.createElement('img');
    capa.src = itemNorm.capaUrl;
    capa.alt = `Capa do álbum ${itemNorm.titulo}`;
    capa.loading = 'lazy';

    const seloAno = document.createElement('span');
    seloAno.className =
      'position-absolute top-0 start-0 m-2 badge bg-dark bg-opacity-75 text-primary border border-primary font-mono';
    seloAno.style.fontSize = '0.625rem';
    seloAno.textContent = itemNorm.anoLancamento;

    moldura.append(capa, seloAno);

    const corpo = document.createElement('section');
    const titulo = document.createElement('h4');
    titulo.className = 'font-title fs-6 text-white mb-1 text-truncate';
    titulo.textContent = itemNorm.titulo;

    const artista = document.createElement('p');
    artista.className = 'font-mono text-secondary small mb-2 text-truncate';
    artista.textContent = itemNorm.artista;

    const rodape = document.createElement('footer');
    rodape.className =
      'd-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 border-top border-secondary-subtle';

    const btnAvaliar = document.createElement('button');
    btnAvaliar.type = 'button';
    btnAvaliar.className = 'btn btn-sm btn-sonora-primary font-mono py-1 px-2';
    btnAvaliar.style.fontSize = '0.7rem';
    btnAvaliar.textContent = '★ Avaliar';
    btnAvaliar.addEventListener('click', () => abrirModalAvaliacao(itemNorm));

    const btnBib = document.createElement('button');
    btnBib.type = 'button';
    btnBib.className = 'btn btn-sm btn-sonora-pill font-mono py-1 px-2';
    btnBib.style.fontSize = '0.7rem';
    btnBib.textContent = '+ Biblioteca';
    btnBib.addEventListener('click', () => salvarSemAvaliacao(itemNorm));

    const linkSpotify = document.createElement('a');
    linkSpotify.className = 'spotify-attribution-pill';
    linkSpotify.href = itemNorm.spotifyUrl;
    linkSpotify.target = '_blank';
    linkSpotify.rel = 'noopener noreferrer';
    linkSpotify.textContent = 'Spotify ↗';

    rodape.append(btnAvaliar, btnBib, linkSpotify);
    corpo.append(titulo, artista, rodape);
    cartao.append(moldura, corpo);
    coluna.appendChild(cartao);
    return coluna;
  }

  async function buscarNoSpotify(textoBruto) {
    const termo = (textoBruto || '').trim();
    if (!termo) return;

    const areaFeedback = document.getElementById('areaFeedbackSpotify');
    const secaoResultados = document.getElementById('secaoResultadosSpotify');
    const resumoBusca = document.getElementById('resumoBuscaSpotify');
    const gradeFaixas = document.getElementById('gradeFaixasSpotify');
    const gradeAlbuns = document.getElementById('gradeAlbunsSpotify');

    if (!carregarPerfilLocal()) {
      exibirAvisoGlobal(
        'Faça login ou crie uma conta no Sonora FM antes de conectar e buscar no Spotify.',
        'warning',
        'areaFeedbackSpotify'
      );
      return;
    }

    if (!SpotifyService.estaConectado()) {
      exibirAvisoGlobal(
        `Conecte sua conta Spotify para buscar "${termo}" em tempo real.`,
        'warning',
        'areaFeedbackSpotify'
      );
      return;
    }

    if (areaFeedback) {
      areaFeedback.innerHTML =
        '<p class="font-mono small text-secondary mb-3">Buscando músicas e álbuns na Spotify Web API...</p>';
    }

    try {
      const dados = await SpotifyService.buscarCatalogo(termo, 'track,album', 8);
      const faixas = (dados.tracks && dados.tracks.items) || [];
      const albuns = (dados.albums && dados.albums.items) || [];

      if (areaFeedback) areaFeedback.textContent = '';
      if (resumoBusca) {
        resumoBusca.textContent = `"${termo}" (${faixas.length} faixas • ${albuns.length} álbuns)`;
      }

      if (gradeFaixas) {
        gradeFaixas.textContent = '';
        faixas.forEach((f) => gradeFaixas.appendChild(criarCardMusica(normalizarItem(f, 'track'))));
      }

      if (gradeAlbuns) {
        gradeAlbuns.textContent = '';
        albuns.forEach((a) => gradeAlbuns.appendChild(criarCardAlbum(normalizarItem(a, 'album'))));
      }

      if (secaoResultados) secaoResultados.classList.remove('d-none');
    } catch (erro) {
      exibirAvisoGlobal(erro.message, 'danger', 'areaFeedbackSpotify');
    }
  }

  if (formBusca) {
    formBusca.addEventListener('submit', (evento) => {
      evento.preventDefault();
      buscarNoSpotify(campoBusca.value);
    });
  }

  if (campoBusca) {
    campoBusca.addEventListener('input', () => {
      clearTimeout(temporizadorBusca);
      const valor = campoBusca.value.trim();
      if (valor.length >= 3 && carregarPerfilLocal() && SpotifyService.estaConectado()) {
        temporizadorBusca = setTimeout(() => buscarNoSpotify(valor), 450);
      }
    });
  }

  async function explorarPorGenero(rotulo, consultaGenero) {
    const gradeRecs = document.getElementById('gradeRecomendacoes');
    const textoMotivo = document.getElementById('motivoRecomendacoes');

    if (consultaGenero === 'para-voce') {
      await carregarRecomendacoes();
      return;
    }

    if (!carregarPerfilLocal()) {
      if (textoMotivo) {
        textoMotivo.textContent =
          'Faça login ou crie uma conta no Sonora FM antes de explorar gêneros no Spotify.';
      }
      exibirAvisoGlobal(
        'Faça login ou crie uma conta no Sonora FM antes de conectar e explorar gêneros no Spotify.',
        'warning',
        'areaFeedbackSpotify'
      );
      return;
    }

    if (!SpotifyService.estaConectado()) {
      if (textoMotivo) {
        textoMotivo.textContent = `Conecte sua conta Spotify para explorar músicas de ${rotulo}.`;
      }
      exibirAvisoGlobal(
        `Conecte sua conta Spotify para explorar músicas de "${rotulo}".`,
        'warning',
        'areaFeedbackSpotify'
      );
      return;
    }

    if (textoMotivo) {
      textoMotivo.textContent = `Carregando músicas de ${rotulo} no Spotify...`;
    }

    try {
      let dados = await SpotifyService.buscarCatalogo(`genre:"${consultaGenero}"`, 'track', 9);
      let faixas = (dados && dados.tracks && dados.tracks.items) || [];

      if (faixas.length === 0) {
        dados = await SpotifyService.buscarCatalogo(consultaGenero, 'track', 9);
        faixas = (dados && dados.tracks && dados.tracks.items) || [];
      }

      if (textoMotivo) {
        textoMotivo.textContent = `Explorando gênero: ${rotulo} (${faixas.length} faixas do Spotify)`;
      }

      if (faixas.length === 0) {
        if (gradeRecs) {
          gradeRecs.innerHTML =
            '<div class="col-12"><article class="card-sonora font-mono small text-secondary text-center">Nenhuma faixa encontrada para este gênero.</article></div>';
        }
        return;
      }

      renderizarGradeRecomendacoes(faixas);
    } catch (erro) {
      if (textoMotivo) textoMotivo.textContent = erro.message;
      exibirAvisoGlobal(erro.message, 'danger', 'areaFeedbackSpotify');
    }
  }

  botoesGenero.forEach((botao) => {
    botao.addEventListener('click', () => {
      botoesGenero.forEach((b) => b.classList.remove('active'));
      botao.classList.add('active');
      const rotulo = botao.textContent.trim();
      const consultaGenero = botao.getAttribute('data-genero') || rotulo.toLowerCase();
      explorarPorGenero(rotulo, consultaGenero);
    });
  });

  window.addEventListener('sonora:pronto', carregarRecomendacoes);
  window.addEventListener('sonora:spotify-alterado', carregarRecomendacoes);
});
