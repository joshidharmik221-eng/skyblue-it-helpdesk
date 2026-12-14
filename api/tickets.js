const { getSheets, ensureSheet, HEADERS } = require('./_google');
const crypto = require('crypto');

function send(res, status, body) { res.status(status).json(body); }
function isAdmin(req) {
  const supplied = req.headers['x-admin-password'];
  const expected = process.env.ADMIN_PASSWORD || '';
  if (!supplied || !expected) return false;
  const a = Buffer.from(String(supplied)); const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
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
      const ticketId = 'SB-' + new Date().toISOString().slice(0,10).replace(/-/g,'') + '-' + crypto.randomBytes(3).toString('hex').toUpperCase();
      const row = [ticketId, new Date().toISOString(), ...['employeeName','department','location','category','priority','description'].map(k => String(body[k]).trim()), 'Open', '', ''];
      await sheets.spreadsheets.values.append({ spreadsheetId, range: 'Tickets!A:K', valueInputOption: 'USER_ENTERED', insertDataOption: 'INSERT_ROWS', requestBody: { values: [row] } });
      return send(res, 201, { ok: true, ticketId });
    }
    if (req.method === 'GET') {
      if (!isAdmin(req)) return send(res, 401, { error: 'Admin password is incorrect.' });
      const result = await sheets.spreadsheets.values.get({ spreadsheetId, range: 'Tickets!A:K' });
      const rows = result.data.values || [];
      const tickets = rows.slice(1).map((r, i) => ({ rowNumber: i + 2, ticketId:r[0]||'', createdAt:r[1]||'', employeeName:r[2]||'', department:r[3]||'', location:r[4]||'', category:r[5]||'', priority:r[6]||'', description:r[7]||'', status:r[8]||'Open', assignedTo:r[9]||'', adminNotes:r[10]||'' })).reverse();
      return send(res, 200, { ok: true, tickets });
    }
    if (req.method === 'PATCH') {
      if (!isAdmin(req)) return send(res, 401, { error: 'Admin password is incorrect.' });
      const { rowNumber, status, assignedTo = '', adminNotes = '' } = req.body || {};
      const row = Number(rowNumber);
      if (!Number.isInteger(row) || row < 2 || !['Open','In Progress','Pending','Resolved','Closed'].includes(status)) return send(res, 400, { error: 'Invalid ticket update.' });
      await sheets.spreadsheets.values.update({ spreadsheetId, range: `Tickets!I${row}:K${row}`, valueInputOption: 'USER_ENTERED', requestBody: { values: [[status, String(assignedTo).slice(0,120), String(adminNotes).slice(0,1000)]] } });
      return send(res, 200, { ok: true });
    }
    res.setHeader('Allow', 'GET, POST, PATCH, OPTIONS');
    return send(res, 405, { error: 'Method not allowed.' });
  } catch (err) {
    console.error(err);
    return send(res, 500, { error: err.message || 'Server error.' });
  }
};
