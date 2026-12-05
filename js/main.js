/**
 * Sonora FM - Interatividade e Lógica Web (Bootstrap 5.3)
 */

document.addEventListener('DOMContentLoaded', () => {
  // Inicialização de Tooltips do Bootstrap se disponíveis
  const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
  if (window.bootstrap && bootstrap.Tooltip) {
    tooltipTriggerList.map(tooltipTriggerEl => new bootstrap.Tooltip(tooltipTriggerEl));
  }

  // Interatividade de Filtro por Estrelas / Categorias
  const filterPills = document.querySelectorAll('.btn-sonora-pill');
  filterPills.forEach(pill => {
    pill.addEventListener('click', (e) => {
      e.preventDefault();
      filterPills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      
      const filterValue = pill.getAttribute('data-filter');
      filterTrackCards(filterValue);
    });
  });

  // Simulação de Player de Áudio / Reprodução
  const playButtons = document.querySelectorAll('.btn-play-trigger');
  playButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const trackName = btn.getAttribute('data-track') || 'Neon Horizon';
      const artistName = btn.getAttribute('data-artist') || 'CyberPulse';
      toggleTrackPlay(btn, trackName, artistName);
    });
  });

  // Validação nativa de formulários Bootstrap
  const forms = document.querySelectorAll('.needs-validation');
  Array.from(forms).forEach(form => {
    form.addEventListener('submit', event => {
      if (!form.checkValidity()) {
        event.preventDefault();
        event.stopPropagation();
      }
      form.classList.add('was-validated');
    }, false);
  });
});

/**
 * Filtra os cards de faixas na tela principal
 */
function filterTrackCards(filter) {
  const cards = document.querySelectorAll('.track-card-item');
  cards.forEach(card => {
    if (!filter || filter === 'all') {
      card.style.display = 'block';
    } else if (filter === '5.0') {
      const rating = card.getAttribute('data-rating');
      card.style.display = (rating === '5.0') ? 'block' : 'none';
    } else if (filter === '4.0+') {
      const rating = parseFloat(card.getAttribute('data-rating') || '0');
      card.style.display = (rating >= 4.0) ? 'block' : 'none';
    } else if (filter === 'fav') {
      const isFav = card.getAttribute('data-favorite') === 'true';
      card.style.display = isFav ? 'block' : 'none';
    }
  });
}

/**
 * Alterna estado de reprodução
 */
function toggleTrackPlay(btn, track, artist) {
  const isPlaying = btn.classList.contains('playing');
  const allBtns = document.querySelectorAll('.btn-play-trigger');
  
  allBtns.forEach(b => {
    b.classList.remove('playing');
    const icon = b.querySelector('.material-symbols-outlined');
    if (icon) icon.textContent = 'play_arrow';
  });

  if (!isPlaying) {
    btn.classList.add('playing');
    const icon = btn.querySelector('.material-symbols-outlined');
    if (icon) icon.textContent = 'pause';
    
    // Atualiza barra do player se existir
    const playerTrackTitle = document.getElementById('playerTrackTitle');
    const playerTrackArtist = document.getElementById('playerTrackArtist');
    if (playerTrackTitle) playerTrackTitle.textContent = track;
    if (playerTrackArtist) playerTrackArtist.textContent = artist;
  }
}

/**
 * Alterna visualização de senha nos formulários de Login/Cadastro
 */
function togglePasswordVisibility(inputId, iconId) {
  const input = document.getElementById(inputId);
  const icon = document.getElementById(iconId);
  if (!input) return;

  if (input.type === 'password') {
    input.type = 'text';
    if (icon) icon.textContent = 'visibility_off';
  } else {
    input.type = 'password';
    if (icon) icon.textContent = 'visibility';
  }
}

