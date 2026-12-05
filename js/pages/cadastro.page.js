/**
 * Sonora FM - Controlador da página Cadastro (ID 11, ID 12, ID 13, ID 14, ID 20, ID 22)
 */

import { UsuarioCadastro } from '../model/avaliacao.model.js';
import { buscarUsuarioPorEmail, cadastrarUsuario } from '../service/api.service.js';
import { salvarPerfilLocal } from '../service/storage.service.js';
import { REGEX_EMAIL, validarComRegex } from '../util/validators.util.js';

document.addEventListener('DOMContentLoaded', () => {
  const $ = window.jQuery;
  const formulario = document.getElementById('formCadastro');
  const campoNome = document.getElementById('cadastroNome');
  const campoEmail = document.getElementById('cadastroEmail');
  const campoSenha = document.getElementById('cadastroSenha');
  const checkNovidades = document.getElementById('cadastroNovidades');

  if (!formulario) return;

  function exibirMensagem(texto, tipo) {
    if ($) {
      $('#avisoCadastro')
        .stop(true, true)
        .hide()
        .html('')
        .append($('<div>').addClass(`alert alert-${tipo} font-mono small mb-3`).text(texto))
        .fadeIn(250);
    }
  }

  function validarCampos() {
    let valido = true;

    if (campoNome.value.trim().length < 3) {
      campoNome.setCustomValidity('Informe um nome com pelo menos 3 caracteres.');
      valido = false;
    } else {
      campoNome.setCustomValidity('');
    }

    if (
      !validarComRegex(campoEmail, REGEX_EMAIL, 'Informe um e-mail válido (ex.: nome@dominio.com).')
    ) {
      valido = false;
    }

    if (campoSenha.value.length < 8) {
      campoSenha.setCustomValidity('A senha deve ter pelo menos 8 caracteres.');
      valido = false;
    } else {
      campoSenha.setCustomValidity('');
    }

    return valido;
  }

  [campoNome, campoEmail, campoSenha].forEach((campo) => {
    campo.addEventListener('input', validarCampos);
  });

  $(formulario).on('submit', async (evento) => {
    evento.preventDefault();
    evento.stopPropagation();

    const camposOk = validarCampos();
    formulario.classList.add('was-validated');

    if (!camposOk || !formulario.checkValidity()) {
      exibirMensagem('Corrija os campos destacados antes de criar sua conta.', 'danger');
      return;
    }

    const plataformaEscolhida =
      document.querySelector('input[name="plataformaStreaming"]:checked')?.value || 'Spotify';

    const novoUsuario = new UsuarioCadastro({
      nome: campoNome.value.trim(),
      email: campoEmail.value.trim().toLowerCase(),
      senha: campoSenha.value,
      plataforma: plataformaEscolhida,
      aceitaNovidades: checkNovidades ? checkNovidades.checked : false
    });

    const botaoEnviar = formulario.querySelector('button[type="submit"]');
    if (botaoEnviar) botaoEnviar.disabled = true;

    try {
      const existentes = await buscarUsuarioPorEmail(novoUsuario.email);
      if (Array.isArray(existentes) && existentes.length > 0) {
        campoEmail.setCustomValidity('Este e-mail já está cadastrado.');
        exibirMensagem(
          'Já existe uma conta com este e-mail. Faça login ou use outro e-mail.',
          'warning'
        );
        if (botaoEnviar) botaoEnviar.disabled = false;
        return;
      }

      const criado = await cadastrarUsuario(novoUsuario);
      salvarPerfilLocal(criado);

      exibirMensagem(`Conta criada com sucesso para ${criado.nome}! Redirecionando...`, 'success');
      window.location.assign('index.html');
    } catch (erro) {
      exibirMensagem(erro.message, 'danger');
      if (botaoEnviar) botaoEnviar.disabled = false;
    }
  });
});
