/**
 * Sonora FM - Controlador da página Login (ID 11, ID 12, ID 14, ID 20, ID 23)
 */

import { buscarUsuarioPorEmail } from '../service/api.service.js';
import { salvarPerfilLocal } from '../service/storage.service.js';
import { REGEX_EMAIL, validarComRegex } from '../util/validators.util.js';

document.addEventListener('DOMContentLoaded', () => {
  const $ = window.jQuery;
  const form = document.getElementById('loginForm');
  const emailInput = document.getElementById('usernameInput');
  const passwordInput = document.getElementById('passwordInput');

  if (!form) return;

  function showLoginFeedback(message, type) {
    if ($) {
      $('#loginFeedback')
        .stop(true, true)
        .hide()
        .html('')
        .append($('<div>').addClass(`alert alert-${type} font-mono small mb-3`).text(message))
        .fadeIn(250);
    }
  }

  emailInput.addEventListener('input', () => {
    validarComRegex(emailInput, REGEX_EMAIL, 'Informe um e-mail válido.');
  });

  $(form).on('submit', async (event) => {
    event.preventDefault();
    event.stopPropagation();

    const emailOk = validarComRegex(emailInput, REGEX_EMAIL, 'Informe um e-mail válido.');
    form.classList.add('was-validated');

    if (!emailOk || !form.checkValidity()) {
      showLoginFeedback('Preencha seu e-mail e senha corretamente.', 'danger');
      return;
    }

    const email = emailInput.value.trim().toLowerCase();
    const senha = passwordInput.value;

    try {
      const usuarios = await buscarUsuarioPorEmail(email);
      if (!Array.isArray(usuarios) || usuarios.length === 0) {
        showLoginFeedback(
          'Nenhuma conta encontrada com este e-mail. Crie uma conta do zero em "Criar conta".',
          'warning'
        );
        return;
      }

      const usuario = usuarios[0];
      if (usuario.senha !== senha) {
        showLoginFeedback('Senha incorreta. Tente novamente.', 'danger');
        return;
      }

      // ID 14: Persiste o usuário autenticado no Web Storage
      salvarPerfilLocal(usuario);
      showLoginFeedback(`Bem-vindo de volta, ${usuario.nome}! Redirecionando...`, 'success');

      setTimeout(() => {
        window.location.assign('index.html');
      }, 700);
    } catch (err) {
      showLoginFeedback(err.message, 'danger');
    }
  });
});
