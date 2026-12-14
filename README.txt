# SKY BLUE IT Helpdesk Management System

This package preserves the original SKY BLUE project, including its Vercel API routes and Google Sheets integration. The supplied logo is included and wired into the website header, browser favicon, Apple touch icon, and web app manifest.

## Logo files

The original logo is `public/skyblue-de.webp`. A PNG copy, `public/skyblue-de.png`, is included for browser icon compatibility. Vercel serves files inside `public/` from the site root, so the correct URLs are `/skyblue-de.webp` and `/skyblue-de.png`.

## Project structure

- `index.html` — employee portal and admin dashboard
- `style.css` — responsive styling
- `app.js` — frontend behavior
- `api/` — existing Vercel API routes
- `public/` — logo images
- `manifest.json` — installable app metadata and icons
- `vercel.json` — Vercel function configuration
- `package.json` — project dependencies and scripts

## Deploy to Vercel

1. Extract this ZIP.
2. Upload/replace the project files in the root of the GitHub repository. Keep the `api/` and `public/` folders intact.
3. Commit and push to GitHub.
4. In Vercel, redeploy the latest commit.
5. Test the logo directly by opening `https://YOUR-DOMAIN/skyblue-de.webp` and `https://YOUR-DOMAIN/skyblue-de.png`.

## Existing Google Sheets backend

The original API files are preserved. Configure the environment variables required by your existing API in Vercel Project Settings. Do not commit service-account credentials, API keys, or passwords to GitHub.

## Browser cache

After deployment, hard-refresh the site with Ctrl+F5. If the old favicon remains, close the tab and reopen the site after deployment.
