(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const form = $('ticketForm');
  let adminPin = '';
  let tickets = [];
  let toastTimer;

  const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function notice(id, message, error = false) {
    const el = $(id); el.textContent = message; el.classList.toggle('error', error);
  }
  function toast(message) {
    const el = $('toast'); el.textContent = message; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 3000);
  }
  async function api(url, options = {}) {
    const response = await fetch(url, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...(adminPin ? { 'x-admin-pin': adminPin } : {}), ...(options.headers || {}) }
    });
    let data = {};
    try { data = await response.json(); } catch {}
    if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
    return data;
  }

  $('year').textContent = new Date().getFullYear();
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const submit = $('submitBtn');
    submit.disabled = true; submit.textContent = 'Submitting…';
    try {
      const data = Object.fromEntries(new FormData(form).entries());
      const result = await api('/api/tickets', { method: 'POST', body: JSON.stringify(data) });
      form.reset();
      notice('formNotice', result.emailSent
        ? `Ticket submitted successfully. Your Ticket ID is ${result.ticketId}. IT Team has been notified by email.`
        : `Ticket saved successfully. Your Ticket ID is ${result.ticketId}. ${result.emailMessage || 'Email notification is not configured yet.'}`);
      if (adminPin) await loadTickets();
    } catch (error) {
      notice('formNotice', error.message || 'Could not submit ticket. Please try again.', true);
    } finally {
      submit.disabled = false; submit.innerHTML = 'Submit Ticket <span>→</span>';
    }
  });

  function showAdmin(show) {
    $('employeePanel').classList.toggle('hidden', show);
    $('adminPanel').classList.toggle('hidden', !show);
    $('pageTitle').textContent = show ? 'IT Support Dashboard' : 'How can we help you today?';
    $('pageSub').textContent = show ? 'Manage employee support requests.' : 'Submit an IT issue and our support team will get back to you.';
    if (!show) {
      adminPin = ''; tickets = [];
      $('adminPin').value = '';
      $('loginBox').classList.remove('hidden'); $('dashboard').classList.add('hidden');
    }
  }
  $('adminTab').addEventListener('click', () => showAdmin($('adminPanel').classList.contains('hidden')));
  $('loginBtn').addEventListener('click', login);
  $('adminPin').addEventListener('keydown', (event) => { if (event.key === 'Enter') login(); });
  async function login() {
    const pin = $('adminPin').value.trim();
    if (!pin) return notice('loginNotice', 'Please enter your IT Admin PIN.', true);
    adminPin = pin;
    $('loginBtn').disabled = true;
    try {
      await loadTickets();
      $('loginBox').classList.add('hidden'); $('dashboard').classList.remove('hidden');
      notice('loginNotice', '');
    } catch (error) {
      adminPin = '';
      notice('loginNotice', error.message === 'Incorrect PIN.' ? 'Incorrect PIN. Please try again.' : error.message, true);
    } finally { $('loginBtn').disabled = false; }
  }
  $('logoutBtn').addEventListener('click', () => showAdmin(false));
  $('refreshBtn').addEventListener('click', () => loadTickets().catch(e => toast(e.message)));
  $('searchTickets').addEventListener('input', renderDashboard);

  async function loadTickets() {
    const result = await api('/api/tickets', { method: 'GET' });
    tickets = result.tickets || [];
    renderDashboard();
  }
  function renderDashboard() {
    if (!adminPin) return;
    $('totalCount').textContent = tickets.length;
    $('openCount').textContent = tickets.filter(t => t.status === 'Open').length;
    $('progressCount').textContent = tickets.filter(t => t.status === 'In Progress').length;
    $('resolvedCount').textContent = tickets.filter(t => ['Resolved','Closed'].includes(t.status)).length;
    const query = $('searchTickets').value.trim().toLowerCase();
    const filtered = tickets.filter(t => [t.ticketId,t.employeeName,t.department,t.location,t.category,t.priority,t.description,t.status].join(' ').toLowerCase().includes(query));
    const list = $('ticketList');
    if (!filtered.length) {
      list.innerHTML = `<div class="empty">${tickets.length ? 'No tickets match your search.' : 'No tickets have been submitted yet.'}</div>`;
      return;
    }
    list.innerHTML = filtered.map(t => {
      const date = t.createdAt ? new Date(t.createdAt).toLocaleString() : '';
      const statusClass = String(t.status).toLowerCase().replaceAll(' ', '-');
      return `<article class="ticket">
        <div class="ticket-top"><div><h3>${escapeHTML(t.employeeName)} <span class="ticket-meta">· ${escapeHTML(t.ticketId)}</span></h3>
        <div class="ticket-meta">${escapeHTML(t.department)} · ${escapeHTML(t.location)} · ${escapeHTML(date)}</div></div>
        <div class="pills"><span class="pill">${escapeHTML(t.priority)}</span><span class="pill status-${statusClass}">${escapeHTML(t.status)}</span></div></div>
        <p class="ticket-meta">${escapeHTML(t.category)}</p><p class="ticket-desc">${escapeHTML(t.description)}</p>
        <div class="ticket-actions">
          <label>Status<select data-status-id="${t.rowNumber}">
            ${['Open','In Progress','Pending','Resolved','Closed'].map(s => `<option ${t.status===s?'selected':''}>${s}</option>`).join('')}
          </select></label>
          <label>Assigned To<input data-assignee-id="${t.rowNumber}" value="${escapeHTML(t.assignedTo)}" placeholder="IT team member" maxlength="120"></label>
          <label>IT Notes<input data-notes-id="${t.rowNumber}" value="${escapeHTML(t.adminNotes)}" placeholder="Internal notes" maxlength="1000"></label>
          <button class="outline" type="button" data-update-id="${t.rowNumber}">Save update</button>
        </div></article>`;
    }).join('');
    list.querySelectorAll('[data-update-id]').forEach(button => button.addEventListener('click', async () => {
      const rowNumber = Number(button.dataset.updateId);
      const status = list.querySelector(`[data-status-id="${rowNumber}"]`).value;
      const assignedTo = list.querySelector(`[data-assignee-id="${rowNumber}"]`).value;
      const adminNotes = list.querySelector(`[data-notes-id="${rowNumber}"]`).value;
      button.disabled = true; button.textContent = 'Saving…';
      try {
        await api('/api/tickets', { method: 'PATCH', body: JSON.stringify({ rowNumber, status, assignedTo, adminNotes }) });
        await loadTickets(); toast('Ticket updated successfully.');
      } catch (error) { toast(error.message); button.disabled = false; button.textContent = 'Save update'; }
    }));
  }
})();
