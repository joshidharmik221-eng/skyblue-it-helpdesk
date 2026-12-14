# SKY BLUE IT Helpdesk Management System

Vercel-ready project with the supplied SKY BLUE logo, employee ticket form, admin dashboard, and Google Sheets API routes.

## Logo
The supplied logo is included in `public/skyblue-logo.webp` and `public/skyblue-logo.png`. The header, favicon, Apple touch icon, and web app manifest all use these exact paths. Vercel serves files in `public/` from the website root.

## Deploy to Vercel
1. Extract this ZIP.
2. Upload **the contents of this folder** to the ROOT of your GitHub repository. The root should directly contain `index.html`, `app.js`, `style.css`, `manifest.json`, `package.json`, `vercel.json`, `api/`, and `public/`. Do not upload an extra enclosing project folder.
3. In Vercel, import the GitHub repository (or open the existing project) and deploy the `main` branch.
4. In Project Settings → Build and Deployment, use Framework Preset `Other`, leave Build Command empty, and leave Output Directory empty. Root Directory should be `./`.
5. Confirm the required Google Sheets environment variables are configured before using ticket submission: `GOOGLE_SHEET_ID`, `GOOGLE_SERVICE_ACCOUNT_JSON`, and `ADMIN_PASSWORD`.
6. After deployment, test `https://YOUR-DOMAIN/skyblue-logo.webp` and `https://YOUR-DOMAIN/skyblue-logo.png`, then open the homepage and press Ctrl+F5.

## Important
- This project includes API routes under `api/` that use Google Sheets. The Google service account must have access to the target spreadsheet.
- Never publish service-account JSON or admin passwords in GitHub. Add them only in Vercel Environment Variables.
- If the site shows Vercel 404, check that `index.html` is at the repository root and Vercel Root Directory is `./`.
