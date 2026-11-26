# Public Deployment & Supabase Setup Guide

Follow these exact steps to publish **TACTICAL LOADOUT LAB** on a public HTTPS URL using **GitHub Pages** and **Supabase** without visitors needing to install anything or run localhost.

---

## 1. Create the GitHub Repository
1. Sign in to [github.com](https://github.com) and click **New repository**.
2. Name the repository (for example, `tactical-loadout-lab`).
3. Set visibility to **Public** (required for free GitHub Pages on standard accounts).
4. Leave "Add a README" unchecked so you can push this project directly.
5. Click **Create repository** and copy the repository URL (`https://github.com/<USERNAME>/tactical-loadout-lab.git`).

---

## 2. Upload the Project to GitHub
Open a terminal inside the project folder and run:

```bash
git init
git add .
git commit -m "Initial release: TACTICAL LOADOUT LAB"
git branch -M main
git remote add origin https://github.com/<USERNAME>/tactical-loadout-lab.git
git push -u origin main
```

> Never commit `.env` files containing private keys. `.env` is ignored by `.gitignore`; `.env.example` contains only placeholder keys.

---

## 3. Configure GitHub Pages Deployment
This repository already includes `.github/workflows/deploy.yml`, `vite.config.ts` (`base: process.env.VITE_BASE_PATH || './'`), `HashRouter`, and `public/404.html`.

1. Open your repository on GitHub.
2. Go to **Settings -> Pages**.
3. Under **Build and deployment -> Source**, select **GitHub Actions**.

---

## 4. Set Up Supabase (For Real-Time Community Features)
*(Core Roulette, AI Loadouts, Valorant Lab, and News work even without Supabase. Complete this step to enable live Chatrooms and Find Teammates.)*

1. Go to [supabase.com](https://supabase.com) and click **New Project**.
2. Open **Authentication -> Providers -> Anonymous Sign-Ins** and toggle **Enable Anonymous Sign-Ins** to **ON**, then click **Save**.
3. Open **SQL Editor -> New Query**, paste the entire contents of `supabase/schema.sql`, and click **Run**.
   - This creates `profiles`, `chat_rooms`, `chat_messages`, `user_reports`, and `user_blocks` with Row Level Security (RLS), server-side rate limiting, and Realtime enabled.
4. Go to **Project Settings -> API** and copy:
   - **Project URL** (`https://xxxx.supabase.co`)
   - **anon / public key** (never use the `service_role` key in frontend code!)
5. In your GitHub repository, go to **Settings -> Secrets and variables -> Actions -> New repository secret** and add:
   - `VITE_SUPABASE_URL` = your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase anon public key

---

## 5. Publish the Public Website
1. Go to the **Actions** tab in your GitHub repository.
2. Select **Deploy TACTICAL LOADOUT LAB to GitHub Pages** and click **Run workflow** (or push any commit to `main`).
3. Wait ~1–2 minutes for the `build` and `deploy` jobs to finish.
4. Your public HTTPS URL will appear in the `deploy` job and under **Settings -> Pages**, typically:
   `https://<USERNAME>.github.io/tactical-loadout-lab/`

---

## 6. Updating the Website Later
Whenever you edit code, add new curated news, or update tutorials:

```bash
git add .
git commit -m "Update tactical content"
git push origin main
```

GitHub Actions will automatically rebuild and republish the live site within ~1–2 minutes. Live agent, weapon, map, and patch data from `https://valorant-api.com/v1/` also auto-updates dynamically for visitors without requiring a site redeploy.
