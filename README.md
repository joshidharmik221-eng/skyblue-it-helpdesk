# SKY BLUE IT Helpdesk Management System

Vercel-ready employee ticket portal with SKY BLUE logo, Google Sheets ticket storage, email notifications, and a server-verified IT Admin PIN dashboard.

## 1. Upload to GitHub
Upload the CONTENTS of this folder to the ROOT of your GitHub repository. The root must directly contain `index.html`, `app.js`, `style.css`, `manifest.json`, `package.json`, `vercel.json`, `api/`, and `public/`.

## 2. Vercel project settings
- Framework Preset: Other
- Build Command: leave empty
- Output Directory: leave empty
- Root Directory: `./`

## 3. Required Vercel Environment Variables
Add these in Vercel → Project → Settings → Environment Variables. Apply them to Production (and Preview if you test Preview deployments).

| Variable | Value |
|---|---|
| `GOOGLE_SHEET_ID` | ID from your Google Sheet URL |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | Full service-account JSON contents (paste as one value) |
| `ADMIN_PIN` | Your private IT PIN, 4–12 digits recommended; never commit it to GitHub |
| `RESEND_API_KEY` | API key from your Resend account |
| `IT_NOTIFICATION_EMAIL` | IT team email address that should receive new ticket alerts |
| `EMAIL_FROM` | Verified sender, e.g. `SKY BLUE Helpdesk <tickets@your-verified-domain.com>` |

`ADMIN_PIN` is preferred. For compatibility, the API also accepts the old `ADMIN_PASSWORD` variable if `ADMIN_PIN` is not set. Do not expose either value in frontend code or GitHub.

## 4. Google Sheets access
Create/use a Google Cloud service account, enable Google Sheets API, and share the target spreadsheet with the service-account email as an Editor. `GOOGLE_SERVICE_ACCOUNT_JSON` must contain the complete JSON key contents. The API creates a `Tickets` tab and header row automatically.

## 5. Email notification setup (Resend)
1. Create a Resend account and add/verify a sending domain.
2. Create an API key.
3. Set `RESEND_API_KEY` to that key.
4. Set `IT_NOTIFICATION_EMAIL` to the IT team's receiving inbox.
5. Set `EMAIL_FROM` to a sender address on the verified domain, for example `SKY BLUE Helpdesk <tickets@your-verified-domain.com>`.
6. Redeploy after adding/changing environment variables.

A ticket is saved to Google Sheets first. If email delivery is not configured or the email provider rejects the message, the ticket remains saved and the employee sees a message that email notification did not complete.

## 6. Deploy and test
1. Push the updated files to GitHub.
2. Wait for Vercel deployment to finish.
3. Open the site and submit a test ticket.
4. Confirm it appears in the Google Sheet and the IT inbox receives an alert.
5. Open Admin / IT Team, enter the `ADMIN_PIN`, then test search, assignment, notes, and status updates.

## Logo
Logo files are included in `public/skyblue-logo.webp` and `public/skyblue-logo.png`. Header and icons use `/skyblue-logo.webp` and `/skyblue-logo.png`.

## Security notes
- Never place service-account JSON, API keys, or admin PIN in frontend files or GitHub.
- The PIN is checked by the server API, not by browser JavaScript.
- Use HTTPS (Vercel provides it).
- Restrict who can access Vercel project settings and Google Sheet.
