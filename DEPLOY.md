# Deployment Guide — CodeGraph Studio

Yeh project **100% deploy-ready** hai. Aapke paas 3 super-easy options hain:

## Option 1: Vercel (Fastest — 2 minutes, Free)
1. Apna code GitHub repository mein push karein.
2. [vercel.com](https://vercel.com) → **Add New Project** → repo select karein.
3. `vercel.json` already configured hai — seedha **Deploy** click karein!
4. Live URL mil jayega! **Authentication (`PBKDF2-SHA256` 100k rounds + signed expiring tokens), Dependency Graph, PDF/DOCX/ZIP upload, aur AI/ML Lab sab seedha kaam karenge.**

## Option 2: Netlify (2 minutes, Free)
1. GitHub repo push karein.
2. [netlify.com](https://netlify.com) → **Add new site from Git** → repo select karein.
3. `netlify.toml` auto-detect ho jayega (`npm run build` / `dist`) → **Deploy** click karein!

## Option 3: Render / Docker (Full-Stack with Express + SQLite + bcrypt + JWT)
1. [render.com](https://render.com) → **New → Blueprint** → repo connect karein.
2. `render.yaml` automatically frontend build + Express backend server start kar dega with auto-generated `JWT_SECRET`.
3. Ya Docker se locally/cloud pe chalayein:
   ```bash
   docker build -t codegraph-studio .
   docker run -p 5000:5000 -e JWT_SECRET="your-strong-secret" codegraph-studio
   ```

## Security Checklist Before Deploy
- `.env` aur `server/.env` ko kabhi GitHub pe commit na karein (`.gitignore` already ignores them).
- Production backend pe `JWT_SECRET` hamesha strong random string rakhein.
- Static deploy (Vercel/Netlify) pe koi server secrets required nahi hain.
