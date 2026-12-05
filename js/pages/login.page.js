/**
 * Sonora FM - Controlador da página Login (ID 11, ID 12, ID 14, ID 20, ID 23)
 */

import { buscarUsuarioPorEmail } from '../service/api.service.js';
import { salvarPerfilLocal } from '../service/storage.service.js';
import { REGEX_EMAIL, validarComRegex } from '../util/validators.util.js';

document.addEventListener('DOMContentLoaded', () => {
  const $ = window.jQuery;
  const formulario = document.getElementById('form-login');
  const campoEmail = document.getElementById('login-email');
  const campoSenha = document.getElementById('login-senha');

  if (!formulario) return;

  function exibirMensagem(texto, tipo) {
    if ($) {
      $('#aviso-login')
        .stop(true, true)
        .hide()
        .html('')
        .append($('<div>').addClass(`alert alert-${tipo} fonte-mono small mb-3`).text(texto))
        .fadeIn(250);
    }
  }

  campoEmail.addEventListener('input', () => {
    validarComRegex(campoEmail, REGEX_EMAIL, 'Informe um e-mail válido.');
  });

  $(formulario).on('submit', async (evento) => {
    evento.preventDefault();
    evento.stopPropagation();

    const emailOk = validarComRegex(campoEmail, REGEX_EMAIL, 'Informe um e-mail válido.');
    formulario.classList.add('was-validated');

    if (!emailOk || !formulario.checkValidity()) {
      exibirMensagem('Preencha seu e-mail e senha corretamente.', 'danger');
      return;
    }

    const email = campoEmail.value.trim().toLowerCase();
    const senha = campoSenha.value;

    try {
      const usuarios = await buscarUsuarioPorEmail(email);
      if (!Array.isArray(usuarios) || usuarios.length === 0) {
        exibirMensagem(
          'Nenhuma conta encontrada com este e-mail. Crie uma conta em "Criar conta".',
          'warning'
        );
        return;
      }

      const usuario = usuarios[0];
      if (usuario.senha !== senha) {
        exibirMensagem('Senha incorreta. Tente novamente.', 'danger');
        return;
      }

      salvarPerfilLocal(usuario);
      exibirMensagem(`Bem-vindo de volta, ${usuario.nome}! Redirecionando...`, 'success');
      window.location.assign('index.html');
    } catch (erro) {
      exibirMensagem(erro.message, 'danger');
    }
  });
});
