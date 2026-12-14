/*
 * SKY BLUE Helpdesk - frontend demonstration only.
 * Tickets are stored in this browser's localStorage. This is NOT a shared,
 * secure multi-user backend. Connect authenticated server/API endpoints
 * before using this for real company support tickets.
 */
(() => {
  'use strict';
  const STORAGE_KEY = 'skyblue_helpdesk_tickets_v1';
  const ADMIN_PASSWORD = 'ChangeThisAdminPassword!'; // Demo only; never secure in client-side code.
  const $ = (id) => document.getElementById(id);
  const form = $('ticketForm');
  let isAdmin = false;
  let toastTimer;

  const readTickets = () => {
    try { const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); return Array.isArray(value) ? value : []; }
    catch { return []; }
  };
  const saveTickets = (tickets) => localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets));
  const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const makeId = () => 'SB-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  function notice(id, message, error = false) { const el = $(id); el.textContent = message; el.classList.toggle('error', error); }
  function toast(message) { const el = $('toast'); el.textContent = message; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2600); }

  $('year').textContent = new Date().getFullYear();
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = Object.fromEntries(new FormData(form).entries());
    const ticket = { id: makeId(), ...data, status: 'Open', createdAt: new Date().toISOString() };
    try {
      const tickets = readTickets(); tickets.unshift(ticket); saveTickets(tickets);
      form.reset(); notice('formNotice', `Ticket submitted successfully. Your ticket ID is ${ticket.id}. Keep this ID for reference.`);
      if (isAdmin) renderDashboard();
    } catch (error) { notice('formNotice', 'Could not save ticket in this browser. Check available storage.', true); }
  });

  function showAdmin(show) {
    $('employeePanel').classList.toggle('hidden', show);
    $('adminPanel').classList.toggle('hidden', !show);
    $('pageTitle').textContent = show ? 'IT Support Dashboard' : 'How can we help you today?';
    $('pageSub').textContent = show ? 'Manage employee support requests.' : 'Submit an IT issue and our support team will get back to you.';
    if (!show) { isAdmin = false; $('loginBox').classList.remove('hidden'); $('dashboard').classList.add('hidden'); }
  }
  $('adminTab').addEventListener('click', () => showAdmin($('adminPanel').classList.contains('hidden')));
  $('loginBtn').addEventListener('click', () => {
    if ($('adminPassword').value === ADMIN_PASSWORD) {
      isAdmin = true; $('loginBox').classList.add('hidden'); $('dashboard').classList.remove('hidden'); notice('loginNotice', ''); renderDashboard();
    } else notice('loginNotice', 'Incorrect password.', true);
  });
  $('adminPassword').addEventListener('keydown', (event) => { if (event.key === 'Enter') $('loginBtn').click(); });
  $('logoutBtn').addEventListener('click', () => { $('adminPassword').value = ''; showAdmin(false); });
  $('refreshBtn').addEventListener('click', renderDashboard);
  $('searchTickets').addEventListener('input', renderDashboard);

  function renderDashboard() {
    if (!isAdmin) return;
    const tickets = readTickets();
    $('totalCount').textContent = tickets.length;
    $('openCount').textContent = tickets.filter(t => t.status === 'Open').length;
    $('progressCount').textContent = tickets.filter(t => t.status === 'In Progress').length;
    $('resolvedCount').textContent = tickets.filter(t => t.status === 'Resolved').length;
    const query = $('searchTickets').value.trim().toLowerCase();
    const filtered = tickets.filter(t => [t.id,t.employeeName,t.department,t.location,t.category,t.priority,t.description].join(' ').toLowerCase().includes(query));
    const list = $('ticketList');
    if (!filtered.length) { list.innerHTML = `<div class="empty">${tickets.length ? 'No tickets match your search.' : 'No tickets have been submitted yet.'}</div>`; return; }
    list.innerHTML = filtered.map(t => {
      const date = new Date(t.createdAt).toLocaleString();
      const statusClass = t.status.toLowerCase().replaceAll(' ', '-');
      return `<article class="ticket"><div class="ticket-top"><div><h3>${escapeHTML(t.employeeName)} <span class="ticket-meta">· ${escapeHTML(t.id)}</span></h3><div class="ticket-meta">${escapeHTML(t.department)} · ${escapeHTML(t.location)} · ${escapeHTML(date)}</div></div><div class="pills"><span class="pill">${escapeHTML(t.priority)}</span><span class="pill status-${statusClass}">${escapeHTML(t.status)}</span></div></div><p class="ticket-meta">${escapeHTML(t.category)}</p><p class="ticket-desc">${escapeHTML(t.description)}</p><div class="ticket-actions"><label>Update status<select data-status-id="${escapeHTML(t.id)}"><option ${t.status==='Open'?'selected':''}>Open</option><option ${t.status==='In Progress'?'selected':''}>In Progress</option><option ${t.status==='Resolved'?'selected':''}>Resolved</option></select></label><button class="outline" type="button" data-update-id="${escapeHTML(t.id)}">Save status</button></div></article>`;
    }).join('');
    list.querySelectorAll('[data-update-id]').forEach(button => button.addEventListener('click', () => {
      const id = button.dataset.updateId; const select = list.querySelector(`[data-status-id="${CSS.escape(id)}"]`);
      const updated = readTickets().map(t => t.id === id ? {...t, status: select.value, updatedAt: new Date().toISOString()} : t);
      saveTickets(updated); renderDashboard(); toast('Ticket status updated.');
    }));
  }
})();
