/**
 * Sonora FM - Controlador da página Cadastro (ID 11, ID 12, ID 13, ID 14, ID 20, ID 22)
 */

import { UsuarioCadastro } from '../model/avaliacao.model.js';
import { buscarUsuarioPorEmail, cadastrarUsuario } from '../service/api.service.js';
import { salvarPerfilLocal } from '../service/storage.service.js';
import { REGEX_EMAIL, validarComRegex } from '../util/validators.util.js';

document.addEventListener('DOMContentLoaded', () => {
  const $ = window.jQuery;
  const form = document.getElementById('cadastroForm');
  const nameInput = document.getElementById('regName');
  const emailInput = document.getElementById('regEmail');
  const passwordInput = document.getElementById('regPassword');
  const newsletterCheck = document.getElementById('regNewsletter');

  if (!form) return;

  function showFormFeedback(message, type) {
    if ($) {
      $('#cadastroFeedback')
        .stop(true, true)
        .hide()
        .html('')
        .append($('<div>').addClass(`alert alert-${type} font-mono small mb-3`).text(message))
        .fadeIn(250);
    }
  }

  function validateCustomFields() {
    let valid = true;

    if (nameInput.value.trim().length < 3) {
      nameInput.setCustomValidity('Informe um nome com pelo menos 3 caracteres.');
      valid = false;
    } else {
      nameInput.setCustomValidity('');
    }

    if (
      !validarComRegex(emailInput, REGEX_EMAIL, 'Informe um e-mail válido (ex.: nome@dominio.com).')
    ) {
      valid = false;
    }

    if (passwordInput.value.length < 8) {
      passwordInput.setCustomValidity('A senha deve ter pelo menos 8 caracteres.');
      valid = false;
    } else {
      passwordInput.setCustomValidity('');
    }

    return valid;
  }

  [nameInput, emailInput, passwordInput].forEach((el) => {
    el.addEventListener('input', validateCustomFields);
  });

  $(form).on('submit', async (event) => {
    event.preventDefault();
    event.stopPropagation();

    const customOk = validateCustomFields();
    form.classList.add('was-validated');

    if (!customOk || !form.checkValidity()) {
      showFormFeedback('Corrija os campos destacados antes de criar sua conta.', 'danger');
      return;
    }

    const selectedPlatform =
      document.querySelector('input[name="streamPlatform"]:checked')?.value || 'Spotify';

    const novoUsuario = new UsuarioCadastro({
      nome: nameInput.value.trim(),
      email: emailInput.value.trim().toLowerCase(),
      senha: passwordInput.value,
      plataforma: selectedPlatform,
      aceitaNovidades: newsletterCheck ? newsletterCheck.checked : false
    });

    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    try {
      const existentes = await buscarUsuarioPorEmail(novoUsuario.email);
      if (Array.isArray(existentes) && existentes.length > 0) {
        emailInput.setCustomValidity('Este e-mail já está cadastrado.');
        showFormFeedback(
          'Já existe uma conta com este e-mail. Faça login ou use outro e-mail.',
          'warning'
        );
        if (submitBtn) submitBtn.disabled = false;
        return;
      }

      const criado = await cadastrarUsuario(novoUsuario);
      salvarPerfilLocal(criado);

      showFormFeedback(
        `Conta criada com sucesso para ${criado.nome}! Redirecionando...`,
        'success'
      );

      window.location.assign('index.html');
    } catch (err) {
      showFormFeedback(err.message, 'danger');
      if (submitBtn) submitBtn.disabled = false;
    }
  });
});
