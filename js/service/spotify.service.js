/**
 * Sonora FM - Cliente da Spotify Web API (OAuth 2.0 PKCE)
 * Referência OpenAPI: https://developer.spotify.com/reference/web-api/open-api-schema.yaml
 */

const CLIENT_ID_SPOTIFY = 'd6000830c0ba4d59aff7ae2ac62ffd31';
const URL_AUTORIZACAO = 'https://accounts.spotify.com/authorize';
const URL_TOKEN = 'https://accounts.spotify.com/api/token';
const URL_API_BASE = 'https://api.spotify.com/v1';

// Escopos mínimos necessários para perfil (/me) e biblioteca (/me/library)
const ESCOPOS_MINIMOS = 'user-read-private user-library-read user-library-modify';

const CHAVES_SESSAO = {
  TOKENS: 'sf_spotify_tokens',
  VERIFICADOR: 'sf_spotify_pkce_verifier',
  ESTADO: 'sf_spotify_pkce_state',
  RETORNO: 'sf_spotify_return_to'
};

const MAX_TENTATIVAS_LIMITE = 3;
const ATRASO_BASE_MS = 1000;

class ErroApiSpotify extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.name = 'ErroApiSpotify';
    this.status = status;
  }
}

function obterUrlRetorno() {
  const { protocol, hostname, port, pathname } = window.location;
  if (protocol === 'https:') {
    const pastaBase = pathname.substring(0, pathname.lastIndexOf('/') + 1);
    return `${protocol}//${hostname}${port ? `:${port}` : ''}${pastaBase}index.html`;
  }
  const portaAtiva = port || '5500';
  if (pathname.includes('/atividade/diaro-musical/')) {
    return `http://127.0.0.1:${portaAtiva}/atividade/diaro-musical/index.html`;
  }
  return `http://127.0.0.1:${portaAtiva}/index.html`;
}

function ehLocalhostInvalido() {
  return window.location.hostname === 'localhost';
}

function gerarTextoAleatorio(tamanho) {
  const caracteres = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
  const valores = crypto.getRandomValues(new Uint8Array(tamanho));
  let texto = '';
  for (let i = 0; i < valores.length; i += 1) {
    texto += caracteres[valores[i] % caracteres.length];
  }
  return texto;
}

async function gerarHashSha256(texto) {
  const dados = new TextEncoder().encode(texto);
  return window.crypto.subtle.digest('SHA-256', dados);
}

function codificarBase64Url(buffer) {
  const bytes = new Uint8Array(buffer);
  let binario = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binario += String.fromCharCode(bytes[i]);
  }
  return btoa(binario).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function lerTokensSalvos() {
  try {
    const bruto = localStorage.getItem(CHAVES_SESSAO.TOKENS);
    return bruto ? JSON.parse(bruto) : null;
  } catch {
    return null;
  }
}

function salvarTokens(dadosToken) {
  const atual = lerTokensSalvos();
  const expiraEmSegundos = Number(dadosToken.expires_in) || 3600;
  const registro = {
    access_token: dadosToken.access_token,
    refresh_token: dadosToken.refresh_token || (atual ? atual.refresh_token : null),
    expires_at: Date.now() + expiraEmSegundos * 1000
  };
  localStorage.setItem(CHAVES_SESSAO.TOKENS, JSON.stringify(registro));
  return registro;
}

function limparSessaoSpotify() {
  localStorage.removeItem(CHAVES_SESSAO.TOKENS);
  sessionStorage.removeItem(CHAVES_SESSAO.VERIFICADOR);
  sessionStorage.removeItem(CHAVES_SESSAO.ESTADO);
  sessionStorage.removeItem(CHAVES_SESSAO.RETORNO);
}

function estaConectado() {
  const tokens = lerTokensSalvos();
  return Boolean(tokens && (tokens.access_token || tokens.refresh_token));
}

async function iniciarLogin(urlRetornoPagina = null) {
  if (ehLocalhostInvalido()) {
    throw new ErroApiSpotify(
      400,
      'O Spotify exige http://127.0.0.1 em vez de localhost. Abra o site usando 127.0.0.1.'
    );
  }

  const verificador = gerarTextoAleatorio(96);
  const hash = await gerarHashSha256(verificador);
  const desafio = codificarBase64Url(hash);
  const estado = gerarTextoAleatorio(24);

  sessionStorage.setItem(CHAVES_SESSAO.VERIFICADOR, verificador);
  sessionStorage.setItem(CHAVES_SESSAO.ESTADO, estado);
  if (urlRetornoPagina) {
    sessionStorage.setItem(CHAVES_SESSAO.RETORNO, urlRetornoPagina);
  }

  const parametros = new URLSearchParams({
    client_id: CLIENT_ID_SPOTIFY,
    response_type: 'code',
    redirect_uri: obterUrlRetorno(),
    scope: ESCOPOS_MINIMOS,
    state: estado,
    code_challenge_method: 'S256',
    code_challenge: desafio
  });

  window.location.assign(`${URL_AUTORIZACAO}?${parametros.toString()}`);
}

async function trocarCodigoPorToken(codigo) {
  const verificador = sessionStorage.getItem(CHAVES_SESSAO.VERIFICADOR);
  if (!verificador) {
    throw new ErroApiSpotify(400, 'Verificador PKCE ausente. Inicie o login no Spotify novamente.');
  }

  const resposta = await fetch(URL_TOKEN, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: CLIENT_ID_SPOTIFY,
      grant_type: 'authorization_code',
      code: codigo,
      redirect_uri: obterUrlRetorno(),
      code_verifier: verificador
    })
  });

  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok || !dados.access_token) {
    throw new ErroApiSpotify(
      resposta.status,
      dados.error_description || dados.error || 'Falha ao obter token do Spotify.'
    );
  }

  sessionStorage.removeItem(CHAVES_SESSAO.VERIFICADOR);
  sessionStorage.removeItem(CHAVES_SESSAO.ESTADO);
  return salvarTokens(dados);
}

async function tratarRetornoLogin() {
  const parametros = new URLSearchParams(window.location.search);
  const erro = parametros.get('error');
  const codigo = parametros.get('code');
  const estado = parametros.get('state');

  if (!erro && !codigo) {
    return { tratado: false };
  }

  const urlLimpa = `${window.location.pathname}${window.location.hash || ''}`;
  window.history.replaceState({}, document.title, urlLimpa);

  if (erro) {
    limparSessaoSpotify();
    return { tratado: true, erro: `Autorização cancelada ou negada pelo Spotify (${erro}).` };
  }

  const estadoEsperado = sessionStorage.getItem(CHAVES_SESSAO.ESTADO);
  if (!estadoEsperado || estado !== estadoEsperado) {
    limparSessaoSpotify();
    return { tratado: true, erro: 'Estado OAuth inválido. Tente conectar novamente.' };
  }

  try {
    await trocarCodigoPorToken(codigo);
    const destino = sessionStorage.getItem(CHAVES_SESSAO.RETORNO);
    sessionStorage.removeItem(CHAVES_SESSAO.RETORNO);

    if (destino && destino !== window.location.href && !destino.endsWith('login.html')) {
      window.location.assign(destino);
      return { tratado: true, redirecionando: true };
    }
    return { tratado: true, sucesso: true };
  } catch (falha) {
    limparSessaoSpotify();
    return { tratado: true, erro: falha.message };
  }
}

let promessaRenovacao = null;

async function renovarToken() {
  if (promessaRenovacao) return promessaRenovacao;

  promessaRenovacao = (async () => {
    const tokens = lerTokensSalvos();
    if (!tokens || !tokens.refresh_token) {
      limparSessaoSpotify();
      throw new ErroApiSpotify(401, 'Sessão do Spotify expirada. Conecte novamente.');
    }

    const resposta = await fetch(URL_TOKEN, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: CLIENT_ID_SPOTIFY,
        grant_type: 'refresh_token',
        refresh_token: tokens.refresh_token
      })
    });

    const dados = await resposta.json().catch(() => ({}));
    if (!resposta.ok || !dados.access_token) {
      limparSessaoSpotify();
      throw new ErroApiSpotify(
        401,
        dados.error_description || 'Refresh token expirado. Autorize o Spotify novamente.'
      );
    }

    return salvarTokens(dados);
  })().finally(() => {
    promessaRenovacao = null;
  });

  return promessaRenovacao;
}

async function obterTokenValido() {
  const tokens = lerTokensSalvos();
  if (!tokens || !tokens.access_token) {
    throw new ErroApiSpotify(401, 'Conecte sua conta Spotify para usar este recurso.');
  }
  if (Date.now() >= (tokens.expires_at || 0) - 60000) {
    const renovado = await renovarToken();
    return renovado.access_token;
  }
  return tokens.access_token;
}

function aguardar(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function lerMensagemErro(resposta) {
  const corpo = await resposta.json().catch(() => null);
  const mensagemApi = corpo && corpo.error && corpo.error.message ? corpo.error.message : null;

  const mensagensPadrao = {
    400: 'Requisição inválida enviada para a API do Spotify.',
    401: 'Token expirado ou inválido. Conecte o Spotify novamente.',
    403: 'Acesso negado pelo Spotify (verifique os escopos ou sua conta no Dashboard).',
    404: 'Item não encontrado no catálogo do Spotify.',
    429: 'Limite de requisições atingido. Aguarde alguns instantes.'
  };

  return (
    mensagemApi ||
    mensagensPadrao[resposta.status] ||
    `Erro HTTP ${resposta.status} na API do Spotify.`
  );
}

async function requisitarSpotify(caminho, opcoes = {}, tentativa = 0, jaRenovou = false) {
  const token = await obterTokenValido();
  const url = caminho.startsWith('http') ? caminho : `${URL_API_BASE}${caminho}`;

  let resposta;
  try {
    resposta = await fetch(url, {
      ...opcoes,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(opcoes.headers || {})
      }
    });
  } catch {
    throw new ErroApiSpotify(
      0,
      'Falha de conexão com a Spotify Web API. Verifique sua internet ou tente novamente.'
    );
  }

  if (resposta.status === 401 && !jaRenovou) {
    await renovarToken();
    return requisitarSpotify(caminho, opcoes, tentativa, true);
  }

  if (resposta.status === 429 && tentativa < MAX_TENTATIVAS_LIMITE) {
    const segundosEspera = Number.parseInt(resposta.headers.get('Retry-After') || '0', 10);
    const esperaExponencial = ATRASO_BASE_MS * Math.pow(2, tentativa);
    await aguardar(Math.max(segundosEspera * 1000, esperaExponencial));
    return requisitarSpotify(caminho, opcoes, tentativa + 1, jaRenovou);
  }

  if (!resposta.ok) {
    const mensagem = await lerMensagemErro(resposta);
    if (resposta.status === 401) {
      limparSessaoSpotify();
    }
    throw new ErroApiSpotify(resposta.status, mensagem);
  }

  if (resposta.status === 204) return null;

  const tipoConteudo = resposta.headers.get('content-type') || '';
  if (!tipoConteudo.includes('application/json')) return null;

  return resposta.json();
}

async function obterPerfilAtual() {
  return requisitarSpotify('/me');
}

async function buscarCatalogo(termo, tipo = 'track,album', limite = 8) {
  const limiteSeguro = Math.min(Math.max(Number(limite) || 5, 1), 10);
  const parametros = new URLSearchParams({
    q: termo,
    type: tipo,
    limit: String(limiteSeguro)
  });
  return requisitarSpotify(`/search?${parametros.toString()}`);
}

async function verificarNaBiblioteca(uris) {
  if (!uris || uris.length === 0) return [];
  const resultados = [];
  for (let i = 0; i < uris.length; i += 40) {
    const lote = uris.slice(i, i + 40);
    const parametros = new URLSearchParams({ uris: lote.join(',') });
    const respostaLote = await requisitarSpotify(`/me/library/contains?${parametros.toString()}`);
    if (Array.isArray(respostaLote)) {
      resultados.push(...respostaLote);
    }
  }
  return resultados;
}

async function salvarNaBiblioteca(uris) {
  const lista = Array.isArray(uris) ? uris : [uris];
  const parametros = new URLSearchParams({ uris: lista.slice(0, 40).join(',') });
  return requisitarSpotify(`/me/library?${parametros.toString()}`, { method: 'PUT' });
}

async function removerDaBiblioteca(uris) {
  const lista = Array.isArray(uris) ? uris : [uris];
  const parametros = new URLSearchParams({ uris: lista.slice(0, 40).join(',') });
  return requisitarSpotify(`/me/library?${parametros.toString()}`, { method: 'DELETE' });
}

function formatarDuracao(duracaoMs) {
  if (!Number.isFinite(duracaoMs) || duracaoMs <= 0) return '--:--';
  const totalSegundos = Math.floor(duracaoMs / 1000);
  const minutos = Math.floor(totalSegundos / 60);
  const segundos = totalSegundos % 60;
  return `${String(minutos).padStart(2, '0')}:${String(segundos).padStart(2, '0')}`;
}

export const SpotifyService = {
  ErroApiSpotify,
  obterUrlRetorno,
  ehLocalhostInvalido,
  estaConectado,
  iniciarLogin,
  desconectar: limparSessaoSpotify,
  tratarRetornoLogin,
  obterPerfilAtual,
  buscarCatalogo,
  verificarNaBiblioteca,
  salvarNaBiblioteca,
  removerDaBiblioteca,
  formatarDuracao
};

window.SpotifyService = SpotifyService;
