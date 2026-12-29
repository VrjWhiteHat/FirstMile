# FIRSTMILE
From confusion to your next step.

Run: `npm install && npm run dev`. Deploy: push this folder to GitHub, import it in Vercel (Next.js preset). No environment variables are required.

Optional AI: set the variables in `.env.example`. The `/api/extract` route has no login or rate limit, so set a spending cap before adding a key to a public site.

Structure: `lib/` extraction, rules, PDF/OCR, schema; `components/` viewer and report; `app/` pages and provider route.

Limits: English-focused pattern rules can miss or misread requirements; OCR pages are not highlighted; no accounts or database (saved history stays in the browser).
