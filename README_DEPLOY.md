# Loyalty App - Deploy to Render

This repo contains backend (Express + SQLite) and client (Vite React).

## Local run
- Backend:
  cd backend
  npm install
  cp .env.example .env
  npm run dev

- Client:
  cd client
  npm install
  npm run dev

## Deploy to Render (recommended - free tier)
1. Create a GitHub repo and push this project.
2. Go to https://render.com and sign in.
3. Create a new **Web Service** for backend:
   - Connect your GitHub repo
   - Build Command: `npm install`
   - Start Command: `node server.js`
   - Set Environment variables on Render: `JWT_SECRET` (generate a secure value)
4. For client, create a static site on Render:
   - Build Command: `cd client && npm install && npm run build`
   - Publish Directory: `client/dist`
   - Set Environment variable `VITE_API_URL` to your backend URL.

Notes:
- The backend uses SQLite file `loyalty.db` stored in service disk; for persistence across deploys use a managed DB or persistent disk.
