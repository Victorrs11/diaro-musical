/**
 * Sonora FM - Utilitários de Validação e Expressões Regulares (ID 11 & ID 12)
 */

export const REGEX_EMAIL = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
export const REGEX_DATA = /^(0[1-9]|[12]\d|3[01])\/(0[1-9]|1[0-2])\/\d{4}$/;

/**
 * Valida um campo de formulário usando uma expressão regular e setCustomValidity.
 * @param {HTMLInputElement} inputEl
 * @param {RegExp} regex
 * @param {string} mensagemErro
 * @returns {boolean}
 */
export function validarComRegex(inputEl, regex, mensagemErro) {
  if (!inputEl) return false;
  const valor = inputEl.value.trim();

  if (!valor) {
    inputEl.setCustomValidity('Este campo é obrigatório.');
    return false;
  }

  if (!regex.test(valor)) {
    inputEl.setCustomValidity(mensagemErro);
    const feedback = inputEl.parentElement.querySelector('.invalid-feedback');
    if (feedback) {
      feedback.textContent = mensagemErro;
    }
    return false;
  }

  inputEl.setCustomValidity('');
  return true;
}
