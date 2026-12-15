// Progressive enhancement: every gym and brief is readable without JavaScript.
const cards = [...document.querySelectorAll('.gym-card')];
const buttons = [...document.querySelectorAll('[data-filter]')];
const search = document.querySelector('input[type="search"]');
const count = document.querySelector('.result-count');
const empty = document.querySelector('.empty');
document.querySelector('.filterbar').hidden = false;
for (const card of cards) {
  card.dataset.search += ' ' + ['h3', 'figcaption', '.description']
    .map(selector => card.querySelector(selector).textContent.toLocaleLowerCase()).join(' ');
}
let filter = 'all';
function applyFilters() {
  const query = search.value.trim().toLocaleLowerCase();
  let visible = 0;
  for (const card of cards) {
    const matches = (filter === 'all' || card.dataset.category === filter || card.dataset.stack.split(' ').includes(filter)) && card.dataset.search.includes(query);
    card.hidden = !matches;
    if (matches) visible++;
  }
  count.textContent = visible === cards.length ? 'Showing all 10 environments' : `Showing ${visible} of ${cards.length} environments`;
  empty.hidden = visible > 0;
}
buttons.forEach(button => button.addEventListener('click', () => {
  filter = button.dataset.filter;
  buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  applyFilters();
}));
search.addEventListener('input', applyFilters);
document.querySelector('.filterbar').addEventListener('submit', event => event.preventDefault());
function openLinkedGym() {
  let id;
  try { id = decodeURIComponent(location.hash.slice(1)); }
  catch { return; }
  const card = cards.find(item => item.id === id);
  if (!card) return;
  if (card.hidden) {
    search.value = '';
    buttons.find(button => button.dataset.filter === 'all').click();
  }
  card.querySelector('details').open = true;
  card.scrollIntoView();
}
addEventListener('hashchange', openLinkedGym);
openLinkedGym();
