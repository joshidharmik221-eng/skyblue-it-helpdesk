const { getSheets, ensureSheet } = require('./_google');
const crypto = require('crypto');

function send(res, status, body) { return res.status(status).json(body); }
function isAdmin(req) {
  const supplied = req.headers['x-admin-pin'];
  const expected = process.env.ADMIN_PIN || process.env.ADMIN_PASSWORD || '';
  if (!supplied || !expected) return false;
  const a = Buffer.from(String(supplied));
  const b = Buffer.from(String(expected));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
async function sendTicketEmail(ticket) {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.IT_NOTIFICATION_EMAIL;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !to || !from) {
    console.warn('Email notification skipped: configure RESEND_API_KEY, IT_NOTIFICATION_EMAIL, EMAIL_FROM.');
    return { sent: false, reason: 'Email is not configured.' };
  }
  const text = [
    'A new SKY BLUE IT Helpdesk ticket has been created.',
    '',
    `Ticket ID: ${ticket.ticketId}`,
    `Employee: ${ticket.employeeName}`,
    `Department: ${ticket.department}`,
    `Location: ${ticket.location}`,
    `Category: ${ticket.category}`,
    `Priority: ${ticket.priority}`,
    '',
    'Problem Description:',
    ticket.description
  ].join('\n');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from,
      to: [to],
      subject: `[SKY BLUE IT] New ${ticket.priority} Ticket - ${ticket.ticketId}`,
      text
    })
  });
  if (!response.ok) {
    const detail = await response.text();
    console.error('Resend email error:', response.status, detail);
    return { sent: false, reason: 'Ticket saved, but email notification failed.' };
  }
  return { sent: true };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    const { sheets, spreadsheetId } = getSheets();
    await ensureSheet(sheets, spreadsheetId);

    if (req.method === 'POST') {
      const body = req.body || {};
      const required = ['employeeName','department','location','category','priority','description'];
      if (required.some(k => !String(body[k] || '').trim())) return send(res, 400, { error: 'Please complete all required fields.' });
      if (String(body.employeeName).length > 120 || String(body.description).length > 5000) return send(res, 400, { error: 'One or more fields are too long.' });

      const ticket = {
        ticketId: 'SB-' + new Date().toISOString().slice(0,10).replace(/-/g,'') + '-' + crypto.randomBytes(3).toString('hex').toUpperCase(),
        createdAt: new Date().toISOString(),
        employeeName: String(body.employeeName).trim(),
        department: String(body.department).trim(),
        location: String(body.location).trim(),
        category: String(body.category).trim(),
        priority: String(body.priority).trim(),
        description: String(body.description).trim()
      };
      const row = [ticket.ticketId, ticket.createdAt, ticket.employeeName, ticket.department, ticket.location, ticket.category, ticket.priority, ticket.description, 'Open', '', ''];
      await sheets.spreadsheets.values.append({
        spreadsheetId, range: 'Tickets!A:K', valueInputOption: 'USER_ENTERED',
        insertDataOption: 'INSERT_ROWS', requestBody: { values: [row] }
      });

      let email = { sent: false, reason: 'Email notification was not attempted.' };
      try { email = await sendTicketEmail(ticket); }
      catch (error) { console.error('Ticket email failed:', error); email = { sent: false, reason: 'Ticket saved, but email notification failed.' }; }
      return send(res, 201, { ok: true, ticketId: ticket.ticketId, emailSent: email.sent, emailMessage: email.reason || '' });
    }

    if (req.method === 'GET') {
      if (!isAdmin(req)) return send(res, 401, { error: 'Incorrect PIN.' });
      const result = await sheets.spreadsheets.values.get({ spreadsheetId, range: 'Tickets!A:K' });
      const rows = result.data.values || [];
      const tickets = rows.slice(1).map((r, i) => ({
        rowNumber: i + 2, ticketId:r[0]||'', createdAt:r[1]||'', employeeName:r[2]||'',
        department:r[3]||'', location:r[4]||'', category:r[5]||'', priority:r[6]||'',
        description:r[7]||'', status:r[8]||'Open', assignedTo:r[9]||'', adminNotes:r[10]||''
      })).reverse();
      return send(res, 200, { ok: true, tickets });
    }

    if (req.method === 'PATCH') {
      if (!isAdmin(req)) return send(res, 401, { error: 'Incorrect PIN.' });
      const { rowNumber, status, assignedTo = '', adminNotes = '' } = req.body || {};
      const row = Number(rowNumber);
      if (!Number.isInteger(row) || row < 2 || !['Open','In Progress','Pending','Resolved','Closed'].includes(status)) {
        return send(res, 400, { error: 'Invalid ticket update.' });
      }
      await sheets.spreadsheets.values.update({
        spreadsheetId, range: `Tickets!I${row}:K${row}`, valueInputOption: 'USER_ENTERED',
        requestBody: { values: [[status, String(assignedTo).slice(0,120), String(adminNotes).slice(0,1000)]] }
      });
      return send(res, 200, { ok: true });
    }
    res.setHeader('Allow', 'GET, POST, PATCH, OPTIONS');
    return send(res, 405, { error: 'Method not allowed.' });
  } catch (err) {
    console.error(err);
    return send(res, 500, { error: err.message || 'Server error.' });
  }
};
