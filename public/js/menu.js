// Åpner og lukker mobilmenyen, også med Escape-tasten
const button = document.getElementById('meny');
const nav = document.getElementById('nav');
function setMenu(open) {
  nav.classList.toggle('open', open);
  button.setAttribute('aria-expanded', open);
}
button.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); button.focus(); }
});
