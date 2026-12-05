/**
 * Sonora FM - Serviço de Comunicação Assíncrona com JSON Server (ID 22 & ID 23)
 * Tenta sempre a API em http://localhost:3000 primeiro; se estiver indisponível
 * (ex.: acesso pelo GitHub Pages em outro dispositivo), ativa fallback automático no navegador
 * e notifica a interface de forma transparente.
 */

const API_BASE_URL = 'http://localhost:3000';
const CHAVES_BANCO_LOCAL = {
  USUARIOS: 'sonora_banco_usuarios',
  ITENS: 'sonora_banco_itens'
};

let avisoFallbackEmitido = false;

function notificarModoNavegador() {
  if (avisoFallbackEmitido) return;
  avisoFallbackEmitido = true;
  window.dispatchEvent(
    new CustomEvent('sonora:api-offline', {
      detail: {
        mensagem:
          'Servidor local (localhost:3000) indisponível — usando armazenamento do navegador para você continuar usando normalmente.'
      }
    })
  );
}

function lerColecaoLocal(chave) {
  try {
    const bruto = localStorage.getItem(chave);
    return bruto ? JSON.parse(bruto) : [];
  } catch {
    return [];
  }
}

function salvarColecaoLocal(chave, lista) {
  localStorage.setItem(chave, JSON.stringify(lista));
}

function gerarIdLocal() {
  return `loc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

async function requisitarJson(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
  if (!response.ok) {
    throw new Error(`Erro HTTP ${response.status} ao acessar ${endpoint} no JSON Server.`);
  }
  if (response.status === 204) return null;
  return response.json();
}

export async function listarItens(usuarioEmail = null) {
  const query = usuarioEmail ? `?usuarioEmail=${encodeURIComponent(usuarioEmail)}` : '';
  try {
    return await requisitarJson(`/itens${query}`);
  } catch {
    notificarModoNavegador();
    const todos = lerColecaoLocal(CHAVES_BANCO_LOCAL.ITENS);
    return usuarioEmail ? todos.filter((i) => i.usuarioEmail === usuarioEmail) : todos;
  }
}

export async function salvarItemBiblioteca(item) {
  try {
    return await requisitarJson('/itens', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item)
    });
  } catch {
    notificarModoNavegador();
    const lista = lerColecaoLocal(CHAVES_BANCO_LOCAL.ITENS);
    const criado = { ...item, id: gerarIdLocal() };
    lista.push(criado);
    salvarColecaoLocal(CHAVES_BANCO_LOCAL.ITENS, lista);
    return criado;
  }
}

export async function atualizarItemBiblioteca(id, dadosParciais) {
  try {
    return await requisitarJson(`/itens/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dadosParciais)
    });
  } catch {
    notificarModoNavegador();
    const lista = lerColecaoLocal(CHAVES_BANCO_LOCAL.ITENS);
    const indice = lista.findIndex((i) => String(i.id) === String(id));
    if (indice === -1) throw new Error('Item não encontrado na biblioteca local.');
    lista[indice] = { ...lista[indice], ...dadosParciais };
    salvarColecaoLocal(CHAVES_BANCO_LOCAL.ITENS, lista);
    return lista[indice];
  }
}

export async function removerItemBiblioteca(id) {
  try {
    return await requisitarJson(`/itens/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
  } catch {
    notificarModoNavegador();
    const lista = lerColecaoLocal(CHAVES_BANCO_LOCAL.ITENS);
    const atualizada = lista.filter((i) => String(i.id) !== String(id));
    salvarColecaoLocal(CHAVES_BANCO_LOCAL.ITENS, atualizada);
    return null;
  }
}

export async function buscarUsuarioPorEmail(email) {
  const emailNormalizado = email.toLowerCase();
  try {
    return await requisitarJson(`/usuarios?email=${encodeURIComponent(emailNormalizado)}`);
  } catch {
    notificarModoNavegador();
    const usuarios = lerColecaoLocal(CHAVES_BANCO_LOCAL.USUARIOS);
    return usuarios.filter((u) => (u.email || '').toLowerCase() === emailNormalizado);
  }
}

export async function cadastrarUsuario(usuario) {
  try {
    return await requisitarJson('/usuarios', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(usuario)
    });
  } catch {
    notificarModoNavegador();
    const usuarios = lerColecaoLocal(CHAVES_BANCO_LOCAL.USUARIOS);
    const criado = { ...usuario, id: gerarIdLocal() };
    usuarios.push(criado);
    salvarColecaoLocal(CHAVES_BANCO_LOCAL.USUARIOS, usuarios);
    return criado;
  }
}
