(() => {
  'use strict';
  // Co-op Room. Webmaster only for now. All checks are repeated on the server.
  const apiBase = (window.READY_SETCO && window.READY_SETCO.apiBase) || '';
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  const $ = id => document.getElementById(id);
  let token = '';
  let state = null;

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs || {})) {
      if (value === undefined || value === null || value === false) continue;
      if (key === 'text') node.textContent = value; else if (key === 'className') node.className = value; else node.setAttribute(key, value === true ? '' : value);
    }
    for (const child of [].concat(children || [])) if (child) node.append(child);
    return node;
  }
  function status(message, problem) { const box = $('room-status'); box.textContent = message; box.classList.toggle('is-problem', Boolean(problem)); }

  async function request(path, options) {
    const headers = new Headers({ Accept: 'application/json' });
    if (options && options.data) headers.set('Content-Type', 'application/json');
    if (token && local) headers.set('Authorization', 'Bearer ' + token);
    const response = await fetch(apiBase + path, { method: (options && options.method) || 'GET', headers, body: options && options.data ? JSON.stringify(options.data) : undefined, credentials: 'same-origin', cache: 'no-store' });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) { const error = new Error(body.error || 'The Co-op Room could not be reached.'); error.status = response.status; throw error; }
    return body;
  }

  function seatTitle(key) { const seat = state && state.seats.find(item => item.key === key); return seat ? seat.title : 'No seat yet'; }
  function sourceLink(ref) {
    if (!ref) return null;
    if (/^https:\/\//.test(ref) || /^[a-z-]+\.html(#[a-z-]+)?$/.test(ref)) {
      const section = /#sec\.(\d+)$/.exec(ref);
      return el('a', { href: ref, text: section ? 'Co-operatives National Law (Qld) section ' + section[1] : 'Open the guide' });
    }
    return el('span', { text: ref });
  }
  function bucket(task) {
    if (task.status === 'completed') return 'done';
    if (!task.dueDate) return 'open';
    if (task.dueDate < state.today) return 'overdue';
    const soon = new Date(Date.parse(state.today + 'T00:00:00Z') + 7 * 86400000).toISOString().slice(0, 10);
    return task.dueDate <= soon ? 'soon' : 'open';
  }

  function renderCounts() {
    const tasks = state.tasks;
    const counts = [
      ['Still to do', tasks.filter(task => task.status !== 'completed').length],
      ['Overdue', tasks.filter(task => bucket(task) === 'overdue').length],
      ['Due within 7 days', tasks.filter(task => bucket(task) === 'soon').length],
      ['Done', tasks.filter(task => task.status === 'completed').length],
      ['Seats filled', '0 of ' + state.seats.length],
    ];
    $('room-counts').replaceChildren(...counts.map(([label, value]) => el('div', {}, [el('dt', { text: label }), el('dd', { text: String(value) })])));
    $('room-not-built').replaceChildren(...state.notBuilt.map(item => el('li', {}, [el('strong', { text: item.title + ': ' }), item.note])));
  }

  function taskActions(task) {
    const box = el('div', { className: 'room-task-actions' });
    if (task.can.claim && !task.details.claimedBy && task.status !== 'completed') {
      const claim = el('button', { className: 'room-button', type: 'button', text: 'Claim' });
      claim.addEventListener('click', () => act(task, { action: 'claim' }));
      box.append(claim);
    }
    if (task.can.assign && task.status !== 'completed') {
      const select = el('select', { 'aria-label': 'Seat for ' + task.title }, [el('option', { value: '', text: 'No seat yet' }), ...state.seats.map(seat => el('option', { value: seat.key, text: seat.title, selected: task.details.seat === seat.key }))]);
      const assign = el('button', { className: 'room-button', type: 'button', text: 'Assign' });
      assign.addEventListener('click', () => act(task, { action: 'assign', seat: select.value }));
      box.append(el('label', { className: 'room-inline' }, ['Seat', select]), assign);
    }
    if (task.can.complete && task.status !== 'completed') {
      const form = el('form', { className: 'room-complete' });
      const input = el('input', { name: 'evidence', maxlength: '600', required: true, placeholder: 'For example: minutes of 3 March' });
      form.append(el('label', {}, ['What shows it is done', input]), el('button', { className: 'room-button primary', type: 'submit', text: 'Mark done' }));
      form.addEventListener('submit', event => { event.preventDefault(); act(task, { action: 'complete', evidence: input.value }); });
      box.append(form);
    }
    if (task.can.reopen && task.status === 'completed') {
      const reopen = el('button', { className: 'room-button', type: 'button', text: 'Reopen' });
      reopen.addEventListener('click', () => act(task, { action: 'reopen' }));
      box.append(reopen);
    }
    return box;
  }

  function renderTasks() {
    const filter = $('room-task-filter').value, seat = $('room-seat-filter').value;
    const shown = state.tasks.filter(task => {
      const when = bucket(task);
      if (seat && task.details.seat !== seat) return false;
      if (filter === 'all') return true;
      if (filter === 'open') return when !== 'done';
      return when === filter;
    });
    $('room-task-empty').hidden = shown.length > 0;
    $('room-task-list').replaceChildren(...shown.map(task => {
      const when = bucket(task);
      const tags = el('p', { className: 'room-tags' }, [
        task.details.proposedStep ? el('span', { className: 'room-tag', text: 'Proposed step' }) : null,
        el('span', { className: 'room-tag is-' + when, text: when === 'done' ? 'Done' : when === 'overdue' ? 'Overdue' : when === 'soon' ? 'Due soon' : 'To do' }),
        task.details.claimedBy ? el('span', { className: 'room-tag', text: 'Claimed by ' + task.details.claimedBy }) : null,
      ]);
      const facts = el('dl', { className: 'room-facts' }, [
        el('div', {}, [el('dt', { text: 'Seat' }), el('dd', {}, task.details.seat ? el('a', { href: '#seat-' + task.details.seat, text: seatTitle(task.details.seat) }) : 'No seat yet')]),
        el('div', {}, [el('dt', { text: 'Due' }), el('dd', { text: task.dueDate || 'No date set' })]),
        el('div', {}, [el('dt', { text: 'Source' }), el('dd', {}, sourceLink(task.sourceRef) || 'None recorded')]),
        task.details.ruleRef ? el('div', {}, [el('dt', { text: 'Rule' }), el('dd', {}, el('a', { href: task.details.ruleRef, text: 'Rule workbook' }))]) : null,
        task.evidenceRef ? el('div', {}, [el('dt', { text: 'Evidence' }), el('dd', { text: task.evidenceRef })]) : null,
      ]);
      return el('li', { className: 'room-task', id: 'task-' + task.id }, [el('h3', { text: task.title }), tags, el('p', { text: task.body }), task.details.completionCriteria ? el('p', { className: 'room-note', text: 'Done when: ' + task.details.completionCriteria }) : null, facts, taskActions(task)]);
    }));
  }

  function renderSeats() {
    $('room-seat-list').replaceChildren(...state.seats.map(seat => {
      const linked = state.tasks.filter(task => task.details.seat === seat.key && task.status !== 'completed').length;
      return el('article', { className: 'room-seat', id: 'seat-' + seat.key }, [
        el('h3', { text: seat.title }),
        el('p', { className: 'room-tags' }, [el('span', { className: 'room-tag', text: 'Proposed' }), el('span', { className: 'room-tag is-empty', text: 'Empty' })]),
        el('p', {}, [el('strong', { text: 'Source: ' }), seat.sourceUrl ? el('a', { href: seat.sourceUrl, text: seat.source }) : seat.source]),
        el('p', {}, [el('strong', { text: 'What it needs: ' }), seat.requirement]),
        el('h4', { text: 'Plain duties' }), el('ul', {}, seat.duties.map(duty => el('li', { text: duty }))),
        el('p', { className: 'room-note', text: 'Not an appointment. Gives no sign in access. ' + linked + ' open task' + (linked === 1 ? '' : 's') + ' for this seat.' }),
      ]);
    }));
  }

  function render() {
    $('room-setup').hidden = state.setUp || !state.can.setup;
    $('room-new-task').hidden = !state.setUp || !state.can.create;
    const options = state.seats.map(seat => el('option', { value: seat.key, text: seat.title }));
    const seatFilter = $('room-seat-filter'), keep = seatFilter.value;
    seatFilter.replaceChildren(el('option', { value: '', text: 'All seats' }), ...options.map(option => option.cloneNode(true)));
    seatFilter.value = keep;
    $('room-task-form').elements.namedItem('seat').replaceChildren(el('option', { value: '', text: 'No seat yet' }), ...options);
    renderCounts(); renderTasks(); renderSeats();
  }

  async function load(message) {
    try {
      state = await request('/api/admin/room');
      render();
      status(message || (state.setUp ? 'Room loaded. ' + state.tasks.length + ' tasks and ' + state.seats.length + ' proposed seats.' : 'The room is not set up yet.'));
    } catch (error) {
      if (error.status === 401 && local) { $('room-login').hidden = false; status('Enter the local session token to open the room.'); return; }
      if (error.status === 401) { status('Sign in through the member portal to open the Co-op Room.', true); return; }
      status(error.message, true);
    }
  }
  async function act(task, data) {
    try { await request('/api/admin/room/tasks/' + task.id, { method: 'POST', data: { ...data, expectedVersion: task.version } }); await load('Task saved: ' + task.title + '.'); }
    catch (error) { status(error.message, true); }
  }

  $('room-task-filter').addEventListener('change', () => state && renderTasks());
  $('room-seat-filter').addEventListener('change', () => state && renderTasks());
  $('room-setup-button').addEventListener('click', async () => {
    try { await request('/api/admin/room/setup', { method: 'POST', data: {} }); await load('The room is set up. Every seat is proposed and empty.'); }
    catch (error) { status(error.message, true); }
  });
  $('room-task-form').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.target, field = name => form.elements.namedItem(name).value;
    try {
      await request('/api/admin/room/tasks', { method: 'POST', data: { id: crypto.randomUUID(), title: field('title'), seat: field('seat'), dueDate: field('dueDate'), sourceRef: field('sourceRef'), body: field('body') } });
      form.reset(); await load('Task added.');
    } catch (error) { status(error.message, true); }
  });
  $('room-login-form').addEventListener('submit', event => {
    event.preventDefault(); token = event.target.elements.namedItem('token').value; event.target.reset(); $('room-login').hidden = true; load();
  });
  $('room-print').addEventListener('click', () => { document.body.classList.add('room-printing'); window.print(); document.body.classList.remove('room-printing'); });
  load();
})();
