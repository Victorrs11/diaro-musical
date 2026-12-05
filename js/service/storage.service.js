/**
 * Sonora FM - Serviço de Persistência no Web Storage (ID 14)
 * Armazena a sessão local do usuário e preferências de interface em localStorage.
 */

const CHAVES = {
  USUARIO: 'sonora_usuario_ativo',
  PREFERENCIAS: 'sonora_preferencias_ui'
};

export function salvarPerfilLocal(usuario) {
  // Não persiste senha no localStorage
  const perfilSeguro = {
    id: usuario.id || null,
    nome: usuario.nome,
    email: usuario.email,
    plataforma: usuario.plataforma || 'Spotify',
    aceitaNovidades: Boolean(usuario.aceitaNovidades),
    criadoEm: usuario.criadoEm || new Date().toISOString()
  };
  localStorage.setItem(CHAVES.USUARIO, JSON.stringify(perfilSeguro));
  return perfilSeguro;
}

export function carregarPerfilLocal() {
  try {
    const bruto = localStorage.getItem(CHAVES.USUARIO);
    return bruto ? JSON.parse(bruto) : null;
  } catch {
    return null;
  }
}

export function limparPerfilLocal() {
  localStorage.removeItem(CHAVES.USUARIO);
}

export function salvarPreferencias(prefs) {
  const atuais = carregarPreferencias();
  const atualizadas = { ...atuais, ...prefs };
  localStorage.setItem(CHAVES.PREFERENCIAS, JSON.stringify(atualizadas));
  return atualizadas;
}

export function carregarPreferencias() {
  try {
    const bruto = localStorage.getItem(CHAVES.PREFERENCIAS);
    return bruto ? JSON.parse(bruto) : { filtroAtivo: 'all' };
  } catch {
    return { filtroAtivo: 'all' };
  }
}
