const { google } = require('googleapis');

function getSheets() {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  const spreadsheetId = process.env.GOOGLE_SHEET_ID;
  if (!raw || !spreadsheetId) throw new Error('Google Sheets is not configured. Add GOOGLE_SERVICE_ACCOUNT_JSON and GOOGLE_SHEET_ID in Vercel Environment Variables.');
  let credentials;
  try { credentials = JSON.parse(raw); } catch { throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON is not valid JSON.'); }
  const auth = new google.auth.GoogleAuth({ credentials, scopes: ['https://www.googleapis.com/auth/spreadsheets'] });
  return { sheets: google.sheets({ version: 'v4', auth }), spreadsheetId };
}

const HEADERS = ['Ticket ID','Created At','Employee Name','Department','Location / Branch','Category','Priority','Description','Status','Assigned To','Admin Notes'];
async function ensureSheet(sheets, spreadsheetId) {
  const meta = await sheets.spreadsheets.get({ spreadsheetId });
  let sheet = meta.data.sheets?.find(s => s.properties?.title === 'Tickets');
  if (!sheet) {
    const add = await sheets.spreadsheets.batchUpdate({ spreadsheetId, requestBody: { requests: [{ addSheet: { properties: { title: 'Tickets' } } }] } });
    sheet = add.data.replies?.[0]?.addSheet;
  }
  const check = await sheets.spreadsheets.values.get({ spreadsheetId, range: 'Tickets!A1:K1' });
  if (!check.data.values?.length) await sheets.spreadsheets.values.update({ spreadsheetId, range: 'Tickets!A1:K1', valueInputOption: 'RAW', requestBody: { values: [HEADERS] } });
}
module.exports = { getSheets, ensureSheet, HEADERS };
