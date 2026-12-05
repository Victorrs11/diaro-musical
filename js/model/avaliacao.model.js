/**
 * Sonora FM - Modelos de Dados (ID 18)
 */

export class ItemBiblioteca {
  constructor({
    usuarioEmail,
    spotifyUri,
    tipo = 'track',
    titulo,
    artista,
    albumNome = '',
    capaUrl = '',
    duracao = '--:--',
    genero = 'OUTRO',
    spotifyUrl = 'https://open.spotify.com',
    nota = null,
    dataEscuta = '',
    comentario = '',
    favorita = false,
    avaliado = false
  }) {
    this.usuarioEmail = usuarioEmail;
    this.spotifyUri = spotifyUri;
    this.tipo = tipo;
    this.titulo = titulo;
    this.artista = artista;
    this.albumNome = albumNome;
    this.capaUrl = capaUrl;
    this.duracao = duracao;
    this.genero = genero;
    this.nota = avaliado && nota !== null ? Number(nota) : null;
    this.dataEscuta = dataEscuta;
    this.comentario = comentario;
    this.favorita = Boolean(favorita);
    this.avaliado = Boolean(avaliado);
    this.spotifyUrl = spotifyUrl;
    this.criadoEm = new Date().toISOString();
  }
}

export class UsuarioCadastro {
  constructor({ nome, email, senha, plataforma, aceitaNovidades = false }) {
    this.nome = nome;
    this.email = email;
    this.senha = senha;
    this.plataforma = plataforma;
    this.aceitaNovidades = Boolean(aceitaNovidades);
    this.criadoEm = new Date().toISOString();
  }
}
