/**
 * Sonora FM - Serviço de Comunicação Assíncrona com JSON Server (ID 22 & ID 23)
 */

const API_BASE_URL = 'http://localhost:3000';

async function requisitarJson(endpoint, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, options);
  } catch {
    throw new Error(
      'Não foi possível conectar ao JSON Server (http://localhost:3000). Inicie o servidor local com "npm run api".'
    );
  }

  if (!response.ok) {
    throw new Error(`Erro HTTP ${response.status} ao acessar ${endpoint} no JSON Server.`);
  }

  if (response.status === 204) return null;
  return response.json();
}

export async function listarItens(usuarioEmail = null) {
  const query = usuarioEmail ? `?usuarioEmail=${encodeURIComponent(usuarioEmail)}` : '';
  return requisitarJson(`/itens${query}`);
}

export async function salvarItemBiblioteca(item) {
  return requisitarJson('/itens', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(item)
  });
}

export async function atualizarItemBiblioteca(id, dadosParciais) {
  return requisitarJson(`/itens/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dadosParciais)
  });
}

export async function removerItemBiblioteca(id) {
  return requisitarJson(`/itens/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

export async function buscarUsuarioPorEmail(email) {
  return requisitarJson(`/usuarios?email=${encodeURIComponent(email.toLowerCase())}`);
}

export async function cadastrarUsuario(usuario) {
  return requisitarJson('/usuarios', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(usuario)
  });
}
