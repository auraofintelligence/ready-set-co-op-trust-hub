(() => {
  const form = document.querySelector('[data-process-search]');
  const index = document.getElementById('process-search-index');
  const input = document.getElementById('process-query');
  const status = document.getElementById('process-results');
  if (!form || !index || !input || !status) return;
  const entries = [...index.querySelectorAll('[data-search-entry]')];
  const normalise = value => value.toLocaleLowerCase('en-AU').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const filler = new Set(['how', 'do', 'i', 'can', 'a', 'an', 'the', 'to', 'for', 'what', 'about', 'my']);
  const lookup = entries.map(element => ({
    element,
    words: normalise(element.textContent + ' ' + element.dataset.keywords),
  }));
  form.hidden = false;
  input.addEventListener('input', () => {
    const query = normalise(input.value).split(' ').filter(word => word && !filler.has(word));
    let matches = 0;
    for (const { element, words } of lookup) {
      element.hidden = !query.every(word => words.includes(word));
      if (!element.hidden) matches++;
    }
    if (query.length) index.open = true;
    status.textContent = query.length ? matches + (matches === 1 ? ' result' : ' results') : '';
  });
})();
