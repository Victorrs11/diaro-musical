/**
 * Sonora FM - Script Global (ID 14, ID 18, ID 24)
 * Controla a sessão do usuário na barra lateral, a conexão Spotify e os avisos globais.
 */

import { SpotifyService } from './service/spotify.service.js';
import { carregarPerfilLocal, limparPerfilLocal } from './service/storage.service.js';

export function exibirAvisoGlobal(mensagem, tipo = 'info', idDestino = null) {
  const destino =
    (idDestino && document.getElementById(idDestino)) ||
    document.getElementById('avisoAutenticacao') ||
    document.getElementById('areaFeedbackSpotify') ||
    garantirCaixaAvisoGlobal();

  if (!destino) return;

  destino.textContent = '';
  const alerta = document.createElement('div');
  alerta.className = `alert alert-${tipo} alert-dismissible fade show font-mono small mb-3`;
  alerta.setAttribute('role', 'alert');

  const texto = document.createElement('span');
  texto.textContent = mensagem;

  const botaoFechar = document.createElement('button');
  botaoFechar.type = 'button';
  botaoFechar.className = 'btn-close';
  botaoFechar.setAttribute('data-bs-dismiss', 'alert');
  botaoFechar.setAttribute('aria-label', 'Fechar');

  alerta.append(texto, botaoFechar);
  destino.appendChild(alerta);
}

function garantirCaixaAvisoGlobal() {
  let caixa = document.getElementById('avisoGlobalSonora');
  if (!caixa) {
    const principal =
      document.querySelector('main .container-fluid') || document.querySelector('main');
    if (!principal) return null;
    caixa = document.createElement('section');
    caixa.id = 'avisoGlobalSonora';
    principal.prepend(caixa);
  }
  return caixa;
}

export function escolherMelhorCapa(imagens) {
  if (!Array.isArray(imagens) || imagens.length === 0) {
    return 'assets/img/album-neon-horizons-400w.webp';
  }
  return (imagens[1] && imagens[1].url) || imagens[0].url;
}

function iniciarTooltips() {
  const elementos = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
  if (window.bootstrap && bootstrap.Tooltip) {
    elementos.forEach((el) => new bootstrap.Tooltip(el));
  }
}

function iniciarBotoesMostrarSenha() {
  document.querySelectorAll('[data-alternar-senha]').forEach((botao) => {
    botao.addEventListener('click', () => {
      const idCampo = botao.getAttribute('data-alternar-senha');
      const icone = botao.querySelector('.material-symbols-outlined');
      const campo = document.getElementById(idCampo);
      if (!campo) return;

      if (campo.type === 'password') {
        campo.type = 'text';
        if (icone) icone.textContent = 'visibility_off';
      } else {
        campo.type = 'password';
        if (icone) icone.textContent = 'visibility';
      }
    });
  });
}

function atualizarBarraLateralUsuario() {
  const usuario = carregarPerfilLocal();
  const nomeEl = document.getElementById('barraNomeUsuario');
  const subtituloEl = document.getElementById('barraEmailUsuario');
  const acaoConta = document.getElementById('barraAcaoConta');

  if (usuario) {
    if (nomeEl) nomeEl.textContent = usuario.nome;
    if (subtituloEl) subtituloEl.textContent = usuario.email;
    if (acaoConta) {
      acaoConta.title = 'Sair da conta';
      acaoConta.addEventListener('click', (evento) => {
        evento.preventDefault();
        limparPerfilLocal();
        SpotifyService.desconectar();
        window.location.assign('login.html');
      });
    }
  } else {
    if (nomeEl) nomeEl.textContent = 'Visitante';
    if (subtituloEl) subtituloEl.textContent = 'Faça login para conectar';
    if (acaoConta) {
      acaoConta.href = 'login.html';
      acaoConta.title = 'Entrar ou criar conta';
    }
  }
}

function mostrarSpotifyConectado(perfilSpotify) {
  const btnConectar = document.getElementById('btnConectarSpotify');
  const btnDesconectar = document.getElementById('btnDesconectarSpotify');
  const fotoEl = document.getElementById('barraFotoUsuario');
  const nomeEl = document.getElementById('barraNomeUsuario');
  const subtituloEl = document.getElementById('barraEmailUsuario');

  if (btnConectar) {
    btnConectar.classList.add('d-none');
    btnConectar.classList.remove('d-flex');
  }
  if (btnDesconectar) {
    btnDesconectar.classList.remove('d-none');
    btnDesconectar.classList.add('d-flex');
  }

  const usuarioLocal = carregarPerfilLocal();
  const nomeSpotify = perfilSpotify.display_name || perfilSpotify.account_id || 'Spotify';
  const urlFoto =
    Array.isArray(perfilSpotify.images) && perfilSpotify.images.length > 0
      ? perfilSpotify.images[0].url
      : null;

  if (!usuarioLocal && nomeEl) {
    nomeEl.textContent = nomeSpotify;
  }
  if (subtituloEl) {
    subtituloEl.textContent = usuarioLocal
      ? `${usuarioLocal.email} • Spotify`
      : `${nomeSpotify} • Spotify`;
  }
  if (fotoEl && urlFoto) {
    fotoEl.src = urlFoto;
    fotoEl.removeAttribute('srcset');
  }
}

function mostrarSpotifyDesconectado() {
  const usuarioLocal = carregarPerfilLocal();
  const btnConectar = document.getElementById('btnConectarSpotify');
  const btnDesconectar = document.getElementById('btnDesconectarSpotify');

  // Só permite conectar o Spotify se o usuário já estiver logado na conta Sonora FM
  if (btnConectar) {
    btnConectar.classList.toggle('d-none', !usuarioLocal);
    btnConectar.classList.toggle('d-flex', Boolean(usuarioLocal));
  }
  if (btnDesconectar) {
    btnDesconectar.classList.add('d-none');
    btnDesconectar.classList.remove('d-flex');
  }
}

function vincularBotoesSpotify() {
  document.querySelectorAll('[data-conectar-spotify]').forEach((botao) => {
    botao.addEventListener('click', async (evento) => {
      evento.preventDefault();
      if (!carregarPerfilLocal()) {
        exibirAvisoGlobal(
          'Você precisa estar logado em uma conta do Sonora FM antes de conectar o Spotify.',
          'warning'
        );
        return;
      }
      try {
        await SpotifyService.iniciarLogin(window.location.href);
      } catch (erro) {
        exibirAvisoGlobal(erro.message, 'danger');
      }
    });
  });

  document.querySelectorAll('[data-desconectar-spotify]').forEach((botao) => {
    botao.addEventListener('click', (evento) => {
      evento.preventDefault();
      SpotifyService.desconectar();
      mostrarSpotifyDesconectado();
      atualizarBarraLateralUsuario();
      exibirAvisoGlobal('Conta Spotify desconectada.', 'info');
      window.dispatchEvent(new CustomEvent('sonora:spotify-alterado'));
    });
  });
}

async function iniciarAplicacao() {
  iniciarTooltips();
  iniciarBotoesMostrarSenha();
  atualizarBarraLateralUsuario();
  vincularBotoesSpotify();

  const retorno = await SpotifyService.tratarRetornoLogin();
  if (retorno.redirecionando) return;

  if (retorno.erro) {
    exibirAvisoGlobal(retorno.erro, 'danger');
  } else if (retorno.sucesso) {
    exibirAvisoGlobal('Spotify conectado com sucesso ao Sonora FM!', 'success');
  }

  if (SpotifyService.ehLocalhostInvalido()) {
    exibirAvisoGlobal(
      'Você abriu o site via localhost. Para o login do Spotify funcionar, acesse usando http://127.0.0.1.',
      'warning'
    );
  }

  let perfilSpotify = null;
  const usuarioLocal = carregarPerfilLocal();
  if (usuarioLocal && SpotifyService.estaConectado()) {
    try {
      perfilSpotify = await SpotifyService.obterPerfilAtual();
      mostrarSpotifyConectado(perfilSpotify);
    } catch (erro) {
      if (erro.status === 401) {
        mostrarSpotifyDesconectado();
      } else {
        // Mesmo em erro 403/rede, mantém o botão Desconectar visível para trocar de conta
        const btnConectar = document.getElementById('btnConectarSpotify');
        const btnDesconectar = document.getElementById('btnDesconectarSpotify');
        if (btnConectar) {
          btnConectar.classList.add('d-none');
          btnConectar.classList.remove('d-flex');
        }
        if (btnDesconectar) {
          btnDesconectar.classList.remove('d-none');
          btnDesconectar.classList.add('d-flex');
        }
      }
      exibirAvisoGlobal(erro.message, 'warning');
    }
  } else {
    mostrarSpotifyDesconectado();
  }

  window.estadoSonora = { usuarioLocal, perfilSpotify };
  window.dispatchEvent(new CustomEvent('sonora:pronto', { detail: window.estadoSonora }));
}

window.addEventListener('sonora:api-offline', (evento) => {
  if (document.getElementById('formLogin')) return;
  if (evento.detail && evento.detail.mensagem) {
    exibirAvisoGlobal(evento.detail.mensagem, 'info');
  }
});

document.addEventListener('DOMContentLoaded', iniciarAplicacao);
