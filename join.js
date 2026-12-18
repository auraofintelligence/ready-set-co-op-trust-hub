(() => {
  const form = document.querySelector('#interest-form');
  if (!form) return;

  const demoNav = document.querySelector('#join-demo-nav');
  const demoButtons = [...demoNav.querySelectorAll('[data-demo-target]')];
  function showDemoPanel(active) {
    for (const button of demoButtons) {
      button.setAttribute('aria-pressed', String(button === active));
      document.getElementById(button.dataset.demoTarget).hidden = button !== active;
    }
  }
  for (const button of demoButtons) button.addEventListener('click', () => showDemoPanel(button));
  showDemoPanel(demoButtons[0]);
  demoNav.hidden = false;
  const answers = document.querySelector('#join-demo-answers');
  const feedback = document.querySelector('#join-demo-feedback');
  answers.hidden = false;
  answers.addEventListener('change', event => {
    const correct = event.target.value === 'check';
    feedback.hidden = false;
    feedback.dataset.correct = String(correct);
    feedback.textContent = correct
      ? 'That’s right. Checking in first lets you agree on the task and find out where to get help.'
      : 'Have another go. Who can tell you what needs doing and how to do it safely?';
  });

  if (/(^|\.)translate\.goog$/i.test(location.hostname)) {
    form.hidden = true;
    for (const control of form.elements) control.disabled = true;
    form.addEventListener('submit', event => event.preventDefault());
    const notice = document.createElement('section'); notice.className = 'note translated-form-notice';
    const heading = document.createElement('h2'); heading.textContent = 'Use the original website for this form';
    const explanation = document.createElement('p'); explanation.textContent = 'Open the original Ready SET Co-op page to make your enquiry. You can use your browser’s Translate option there to read the form.';
    const link = document.createElement('a'); link.className = 'button primary'; link.textContent = 'Open the original enquiry form';
    link.href = 'https://readysetco-op.com/join.html'; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.referrerPolicy = 'no-referrer';
    notice.append(heading, explanation, link); form.before(notice);
    return;
  }
  const status = document.querySelector('#intake-status');
  const send = document.querySelector('#send-interest');
  const receiptButton = document.querySelector('#download-receipt');
  const organisation = document.querySelector('#organisation-fields');
  let submissionId = crypto.randomUUID();
  let receipt = null;
  let submitted = false;
  const field = name => form.elements.namedItem(name);
  const parameters = new URLSearchParams(location.search);
  const suggestedInterest = parameters.get('interest');
  const suggestedOption = [...form.querySelectorAll('[name=interests]')].find(option => option.value === suggestedInterest);
  if (suggestedOption) {
    suggestedOption.checked = true;
    const topic = parameters.get('topic');
    if (topic && /^[\p{L}\p{N} &(),.'’\-]{1,100}$/u.test(topic) && !field('offer').value) {
      field('offer').value = `I'd like to talk about ${topic}.\n`;
    }
  }
  function updateOrganisationFields() {
    const participantType = field('participantType').value;
    const representing = ['business', 'community'].includes(participantType);
    organisation.hidden = !representing;
    field('organisation').required = participantType === 'business';
    field('authorityConfirmed').required = representing;
    if (!representing) { field('organisation').value = ''; field('authorityConfirmed').checked = false; }
  }
  const suggestedParty = parameters.get('party');
  if (suggestedOption && ['business', 'community'].includes(suggestedParty)) {
    field('participantType').value = suggestedParty;
  }
  if (suggestedInterest === 'working_holiday') {
    document.querySelector('#backpacker-enquiry').hidden = false;
    field('participantType').value = 'worker';
  }
  updateOrganisationFields();
  const software = form.querySelector('[name=interests][value=custom_software]');
  const softwarePlan = document.getElementById('software-plan');
  const task = document.getElementById('software-task');
  const topics = softwarePlan.querySelectorAll('[name=softwareTopics]');
  const resources = form.querySelector('[name=interests][value=resources]');
  const plan = document.getElementById('resource-plan');
  const direction = document.getElementById('resource-direction');
  const terms = document.getElementById('resource-terms');
  const time = document.getElementById('resource-time');
  if (resources.checked && ['offer','need'].includes(parameters.get('direction'))) {
    direction.value = parameters.get('direction');
  }
  function reviewMessage() {
    plan.hidden = !resources.checked;
    plan.disabled = plan.hidden;
    const details = [];
    softwarePlan.hidden = softwarePlan.disabled = !software.checked;
    if (software.checked) {
      if (task.value.trim()) details.push('Custom software · '+task.value.trim());
      for (const topic of topics) if (topic.checked) details.push('Discuss · '+topic.value);
    }
    if (resources.checked) {
      if (direction.value) details.push(direction.selectedOptions[0].textContent);
      if (time.value.trim()) details.push('Possible times · '+time.value.trim());
      if (terms.value) details.push('Terms to discuss · '+terms.value);
    }
    const message = [...details, field('offer').value.trim()].filter(Boolean).join('\n');
    document.getElementById('resource-review').hidden = !details.length;
    document.getElementById('resource-message').textContent = message;
    return message;
  }
  reviewMessage();
  for (const control of [software, task, ...topics, resources, direction, time, terms, field('offer')]) {
    control.addEventListener('input', reviewMessage);
    control.addEventListener('change', reviewMessage);
  }
  const endpoint = `${(window.READY_SETCO?.apiBase || '').replace(/\/$/, '')}/api/intake`;
  function show(message, kind) {
    status.textContent = message;
    status.dataset.kind = kind;
    status.hidden = false;
    status.focus();
  }
  form.addEventListener('change', event => {
    if (event.target.name !== 'participantType') return;
    updateOrganisationFields();
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submitted || !form.reportValidity()) return;
    const interests = [...form.querySelectorAll('[name=interests]:checked')].map(input => input.value);
    if (!interests.length) { show('Choose at least one interest so Luke knows where to start.', 'error'); return; }
    const offer = reviewMessage();
    if (offer.length > 1200) {
      show('Please shorten your message by '+(offer.length-1200)+' characters, including any options you selected.', 'error');
      return;
    }
    const payload = { submissionId, name: field('name').value.trim(), email: field('email').value.trim(), phone: field('phone').value.trim(), organisation: field('organisation').value.trim(), participantType: field('participantType').value, authorityConfirmed: field('authorityConfirmed').checked, interests, offer, consentContact: field('consentContact').checked, consentVersion: '2026-11-19', consentFutureHandover: field('consentFutureHandover').checked };
    send.disabled = true;
    send.textContent = 'Sending…';
    show('Sending your expression of interest…', 'pending');
    try {
      const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), credentials: 'omit' });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.status !== 'received' || !result.reference) throw new Error(result?.error || 'Your enquiry could not be confirmed. Please try again or contact Luke.');
      receipt = { reference: result.reference, status: 'received', submittedAt: new Date().toISOString(), operator: 'Strange But True · ABN 81 913 657 174', enquiry: payload };
      submitted = true;
      show(`Thanks, ${payload.name}. Your interest has been received. Luke will follow up with the next step. Your reference is ${result.reference}.`, 'success');
      receiptButton.hidden = false;
      send.textContent = 'Interest received';
      for (const element of form.elements) if (element !== receiptButton) element.disabled = true;
    } catch (error) {
      show(error.message || 'We could not confirm delivery. Please try again or email sbt4183@gmail.com.', 'error');
      send.disabled = false;
      send.textContent = 'Try sending again';
    }
  });
  receiptButton.addEventListener('click', () => {
    if (!receipt) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(receipt, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a'); link.href = url; link.download = `ready-setco-receipt-${receipt.reference}.json`; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  form.hidden = false;
})();
