(() => {
  const kinds = { paid: 'Paid work', volunteer: 'Volunteering', placement: 'Supervised training placement' };
  const types = { work_rights: 'VEVO work-rights check', licence: 'Licence or clearance', qualification: 'Qualification', english: 'Workplace communication', skill: 'Practical skill' };
  const states = {
    draft: 'Draft', open: 'Open to referrals', closed: 'Closed to new referrals', submitted: 'With the Ready SET Co-op reviewer',
    more_info: 'More information requested', referred: 'Shared with the named host', confirmed: 'Host confirmed their checks',
    declined: 'Declined', withdrawn: 'Withdrawn', verified: 'Verified', expired: 'Expired',
  };
  const el = (tag, label, cls) => {
    const element = document.createElement(tag);
    if (label) element.textContent = label;
    if (cls) element.className = cls;
    return element;
  };
  const option = (value, label) => Object.assign(el('option', label), { value });
  const link = (href, label) => Object.assign(el('a', label), { href });
  const button = (label, action, primary = false) => {
    const control = el('button', label, 'button ' + (primary ? 'primary' : 'secondary'));
    control.type = 'button';
    control.addEventListener('click', action);
    return control;
  };
  const labelFor = (label, control) => {
    const field = el('label', label);
    field.append(control);
    return field;
  };
  const section = (title, copy) => {
    const card = el('article', '', 'portal-record');
    card.append(el('h4', title));
    if (copy) card.append(el('p', copy));
    return card;
  };
  const addLink = (region, href, label) => {
    const p = el('p');
    p.append(link(href, label));
    region.append(p);
  };
  const prettyDate = value => value ? new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Brisbane', dateStyle: 'medium' })
    .format(new Date(value.length === 10 ? value + 'T00:00:00+10:00' : value)) : '';
  const list = entries => {
    const ul = el('ul');
    ul.append(...entries.map(entry => el('li', entry)));
    return ul;
  };

  window.createReadyWorkPortal = ({ api, run }) => {
    const member = document.getElementById('portal-work-member-data');
    const desk = document.getElementById('portal-work-desk-data');
    if (!member || !desk) return null;
    let generation = 0;
    let selectedSite = '';
    const base = '/api/work';

    function reset() {
      generation++;
      selectedSite = '';
      member.replaceChildren();
      desk.replaceChildren();
    }

    async function pageInto(region, href, key, empty, card, initialPage = 1) {
      const revision = generation;
      const append = async page => {
        const result = await api(href + (href.includes('?') ? '&page=' : '?page=') + page);
        if (revision !== generation) return;
        if (page === initialPage) region.replaceChildren();
        region.querySelector(':scope > [data-work-more]')?.remove();
        if (!result[key].length && page === initialPage) region.append(el('p', empty, 'portal-hint'));
        region.append(...result[key].map(card));
        if (result.more) {
          const more = button('Show more', () => run(() => append(page + 1)));
          more.dataset.workMore = '';
          region.append(more);
        }
      };
      await append(initialPage);
    }

    function editRole(role, site, region) {
      const form = el('form', '', 'portal-form portal-form-grid');
      const title = el('h4', role ? 'Edit role draft' : 'Draft a role', 'portal-wide');
      title.tabIndex = -1;
      form.append(title);
      const kind = el('select'); kind.name = 'kind';
      kind.append(...Object.entries(kinds).map(([value, label]) => option(value, label)));
      kind.value = role?.kind ?? 'paid';
      form.append(labelFor('Type of role', kind));
      for (const [name, label, length] of [
        ['title', 'Role title', 120], ['organisation', 'Legal employer or host', 160],
        ['hostUsername', 'Username of the person authorised to receive referrals', 40],
        ['location', 'Worksite or location', 160], ['supervisor', 'Worksite contact or supervisor', 120],
        ['duties', 'Duties and expected hours or dates', 800], ['terms', 'Pay basis or participation arrangements, including required site checks', 800],
        ['recordReviewOn', 'Date to review the referral records', 0],
      ]) {
        const control = el(length === 800 ? 'textarea' : 'input');
        control.name = name;
        if (length) control.maxLength = length;
        else control.type = 'date';
        control.required = true;
        control.value = role?.[name] ?? '';
        const wrapper = labelFor(label, control);
        if (length === 800) wrapper.classList.add('portal-wide');
        form.append(wrapper);
      }
      const group = el('fieldset', '', 'portal-wide portal-work-checks');
      group.append(el('legend', 'Proof Ready SET Co-op needs before referral'),
        el('p', 'List up to six specific checks. For a visa-related check, describe the role and conditions separately. Hosts confirm their own worksite requirements.', 'portal-hint'));
      const checks = el('div');
      function addCheck(value) {
        const row = el('div', '', 'portal-work-check-row');
        const type = el('select');
        type.append(...Object.entries(types).map(([name, label]) => option(name, label)));
        if (value) type.value = value.category;
        const name = el('input');
        name.maxLength = 120;
        name.required = true;
        name.value = value?.label ?? '';
        row.append(labelFor('Type of proof', type), labelFor('What to check', name), button('Remove check', () => {
          row.remove(); add.disabled = false; add.focus();
        }));
        checks.append(row);
        add.disabled = checks.children.length >= 6;
      }
      const add = button('Add a proof requirement', () => {
        addCheck();
        checks.lastElementChild.querySelector('select').focus();
      });
      for (const value of role?.checks ?? []) addCheck(value);
      group.append(checks, add);
      form.append(group);
      const actions = el('div', '', 'portal-actions portal-wide');
      const save = el('button', 'Save role draft', 'button primary');
      save.type = 'submit';
      actions.append(save, button('Cancel', () => region.replaceChildren()));
      form.append(actions);
      const requestId = crypto.randomUUID();
      form.addEventListener('submit', event => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(form));
        run(async () => {
          data.checks = [...checks.children].map(row => ({ category: row.querySelector('select').value, label: row.querySelector('input').value }));
          await api(base + '/roles' + (role ? '/' + role.id : ''), {
            method: role ? 'PATCH' : 'POST', data: { ...data, ...(role ? { expectedVersion: role.version } : { id: requestId, siteId: site }) },
          });
          await loadDesk(site);
        }, 'Role draft saved.');
      });
      region.replaceChildren(form);
      title.focus();
    }

    function roleInfo(role) {
      const card = section(role.title, [kinds[role.kind], role.organisation, role.location].join(' · '));
      card.append(el('p', role.duties), el('p', role.terms), el('p', 'Worksite contact: ' + role.supervisor));
      if (role.checks.length) card.append(el('p', 'Proof needed for the referral'), list(role.checks.map(item => item.label)));
      return card;
    }

    async function loadDesk(site = selectedSite) {
      const revision = generation;
      const result = await api(base + '/desk' + (site ? '?site=' + encodeURIComponent(site) : ''));
      if (revision !== generation) return;
      selectedSite = result.site ?? '';
      desk.replaceChildren();
      if (!selectedSite) return;
      const select = el('select');
      select.append(...result.sites.map(item => option(item.id, item.name)));
      select.value = selectedSite;
      select.addEventListener('change', () => run(() => loadDesk(select.value)));
      const editor = el('div');
      desk.append(labelFor('Group for these roles', select), button('Draft a role', () => editRole(null, select.value, editor), true), editor);
      const roles = el('div', '', 'portal-list');
      desk.append(roles);
      await pageInto(roles, base + '/desk?site=' + encodeURIComponent(selectedSite), 'roles', 'No role drafts in this group yet.', role => {
        const card = roleInfo(role);
        card.append(el('p', states[role.status]), el('p', 'Review records on ' + prettyDate(role.recordReviewOn)));
        const actions = el('div', '', 'portal-actions');
        if (role.status === 'draft') actions.append(button('Edit draft', () => editRole(role, role.siteId, editor)));
        if (result.canPublish && role.status !== 'closed') {
          const state = role.status === 'draft' ? 'open' : 'closed';
          actions.append(button(state === 'open' ? 'Open for referrals' : 'Close to new referrals', () => run(async () => {
            await api(base + '/roles/' + role.id + '/state', { method: 'PATCH', data: { action: state, expectedVersion: role.version } });
            await loadDesk(role.siteId);
          }, state === 'open' ? 'The role is open in Learning & work.' : 'The role is closed to new referrals.')));
        }
        card.append(actions);
        return card;
      });
      if (result.canPublish) {
        const queue = el('div', '', 'portal-list');
        desk.append(el('h4', 'Referral review queue'), queue);
        await pageInto(queue, base + '/referrals?view=review', 'referrals', 'No referrals have been requested yet.', reviewCard);
      }
    }

    function reviewCard(item) {
      const card = section(item.title, item.applicant + ' · ' + states[item.status]);
      card.append(el('p', 'Host: ' + item.organisation));
      if (item.note) card.append(el('p', item.note));
      if (item.status !== 'submitted') return card;
      card.append(el('p', 'Review records on ' + prettyDate(item.recordReviewOn)));
      if (item.checks.length) card.append(list(item.checks.map((check, index) => {
        const proof = item.proof[index];
        return check.label + ' · ' + (proof ? [proof.label, states[proof.status] ?? proof.status, proof.method, proof.issuer, prettyDate(proof.expiresOn)].filter(Boolean).join(' · ') : 'Unavailable');
      })));
      const ready = item.roleOpen && item.proof.every(result => result?.status === 'verified');
      const note = el('textarea');
      note.maxLength = 600;
      const edit = (action, message) => run(async () => {
        if (action !== 'referred' && !note.value.trim()) throw Error('Write a short note for the person first.');
        await api(base + '/referrals/' + item.id, { method: 'PATCH', data: { action, note: note.value, expectedVersion: item.version } });
        await loadDesk();
      }, message);
      const actions = el('div', '', 'portal-actions');
      if (ready) actions.append(button('Share with ' + item.organisation, () => edit('referred', 'Referral shared with the authorised host account.'), true));
      actions.append(button('Ask for information', () => edit('more_info', 'Request saved for the person.')),
        button('Decline referral', () => edit('declined', 'Referral decision saved.')));
      card.append(labelFor('Note to the person for a request or decline', note), actions);
      return card;
    }

    function applicationForm(role, region) {
      const form = el('form', '', 'portal-form');
      const heading = el('h4', 'Ask for a referral to ' + role.organisation);
      heading.tabIndex = -1;
      const contact = el('input');
      contact.type = 'email'; contact.name = 'contact'; contact.maxLength = 254; contact.required = true;
      const selectors = role.checks.map(check => {
        const select = el('select');
        select.append(option('', 'Choose one of your evidence requests'));
        select.required = true;
        return [check, select];
      });
      const loaded = new Set();
      const more = button('Load more of my evidence', () => run(nextEvidencePage));
      let page = 1;
      async function nextEvidencePage() {
        const result = await api('/api/learning/evidence?page=' + page);
        if (!form.isConnected) return;
        page++;
        for (const entry of result.evidence ?? []) {
          if (loaded.has(entry.id)) continue;
          loaded.add(entry.id);
          for (const [check, select] of selectors.filter(([check]) => check.category === entry.category)) {
            select.append(option(entry.id, entry.label + ' · ' + (states[entry.status] ?? entry.status)));
          }
        }
        more.hidden = !result.more;
      }
      form.append(heading, labelFor('Email to share with this host', contact));
      if (selectors.length) {
        const hint = el('p', 'If you need a new check, ');
        const request = link('#portal-learning-request-panel', 'request an evidence check');
        request.addEventListener('click', () => { document.getElementById('portal-learning-request-panel').open = true; });
        hint.append(request, document.createTextNode(' and return when it appears in your profile.'));
        form.append(hint, ...selectors.map(([check, select]) => labelFor(check.label, select)), more);
      }
      const consent = el('input');
      consent.type = 'checkbox'; consent.required = true;
      const consentLabel = el('label', '', 'portal-check');
      consentLabel.append(consent, el('span', 'Once Ready SET Co-op approves this referral, I agree to share my name, email and selected verification results with the authorised account for ' + role.organisation + '.'));
      const submit = el('button', 'Send to Ready SET Co-op for review', 'button primary');
      submit.type = 'submit';
      const actions = el('div', '', 'portal-actions');
      actions.append(submit, button('Cancel', () => region.replaceChildren()));
      form.append(consentLabel, actions);
      form.addEventListener('submit', event => {
        event.preventDefault();
        run(async () => {
          await api(base + '/roles/' + role.id + '/apply', { method: 'POST', data: {
            contact: contact.value, selected: selectors.map(([, select]) => select.value), consent: consent.checked,
          } });
          await loadMember();
        }, 'Ready SET Co-op received your referral request. Follow it under My referrals.');
      });
      region.replaceChildren(form);
      heading.focus();
      return selectors.length ? nextEvidencePage() : Promise.resolve();
    }

    function personalCard(item) {
      const card = section(item.title, item.organisation + ' · ' + states[item.status]);
      if (item.note) card.append(el('p', item.note));
      if (item.status === 'more_info' && item.roleOpen) card.append(el('p', 'Choose the role again below to send your updated checks.'));
      if (['submitted', 'more_info', 'referred', 'confirmed'].includes(item.status)) card.append(button('Withdraw referral', () => run(async () => {
        await api(base + '/referrals/' + item.id, { method: 'PATCH', data: { action: 'withdrawn', expectedVersion: item.version } });
        await loadMember();
      }, 'Referral withdrawn. The host can no longer open it here.')));
      return card;
    }

    function hostCard(item) {
      const card = section(item.title, item.applicant + ' · ' + states[item.status]);
      addLink(card, 'mailto:' + encodeURIComponent(item.contact), item.contact);
      if (item.proof.length) card.append(list(item.proof.map(check =>
        [check.label, check.issuer, 'Checked ' + prettyDate(check.checkedAt), check.expiresOn ? 'Expires ' + prettyDate(check.expiresOn) : ''].filter(Boolean).join(' · '))));
      if (item.status === 'referred') {
        const confirm = el('input'); confirm.type = 'checkbox';
        const label = el('label', '', 'portal-check');
        const what = item.kind === 'paid' ? 'work rights, pay and site induction' :
          item.kind === 'volunteer' ? 'volunteer screening, supervision and site induction' : 'placement arrangements, supervision and site induction';
        label.append(confirm, el('span', 'I completed the host checks that apply, including ' + what + '. I hold the required records.'));
        card.append(label, button('Record host checks', () => run(async () => {
          if (!confirm.checked) throw Error('Confirm your host checks before recording them.');
          await api(base + '/referrals/' + item.id, { method: 'PATCH', data: { action: 'confirmed', expectedVersion: item.version, confirmed: true } });
          await loadMember();
        }, 'Host confirmation saved.')));
      }
      return card;
    }

    async function loadMember() {
      if (!member) return;
      const revision = generation;
      const mine = el('div', '', 'portal-list');
      const roles = el('div', '', 'portal-list');
      const hosts = el('div', '', 'portal-list');
      const editor = el('div');
      const mineHeading = el('h4', 'My referrals');
      const hostSection = el('section', '', 'portal-work-host');
      hostSection.append(el('h4', 'Referrals sent to me as the host'), hosts);
      member.replaceChildren(mineHeading, mine, el('h4', 'Roles you can ask about'), editor, roles, hostSection);
      await Promise.all([
        pageInto(mine, base + '/referrals', 'referrals', 'You have no role referrals yet.', personalCard),
        pageInto(roles, base + '/roles', 'roles', 'No roles are open for referrals yet. ' +
          'You can still build your profile or send an enquiry.', role => {
          const card = roleInfo(role);
          card.append(button('Ask for a referral', () => run(() => applicationForm(role, editor)), true));
          return card;
        }),
        pageInto(hosts, base + '/referrals?view=host', 'referrals', 'There are no current referrals addressed to you.', hostCard),
      ]);
      if (revision === generation && !hosts.querySelector('article')) hostSection.hidden = true;
    }
    return { loadMember, loadDesk, reset };
  };
})();
