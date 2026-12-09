# Dr. Arasi Maran — Interventional Cardiologist Website

Full-stack ready web project for **Dr. Arasi Maran (Interventional Cardiologist, Chennai)**, packaged with a **Vite** multi-page frontend, an **Express (Node.js)** API server, and a **MySQL** database schema ready to push to Git and deploy on **Hostinger**.

## Project Structure

```text
.
├── client/                         # Vite multi-page frontend
│   ├── index.html                  # Home page
│   ├── about.html                  # About Dr. Arasi Maran
│   ├── treatments.html             # Treatments & complex PCI
│   ├── technology.html             # Advanced cardiac technology
│   ├── heart-health.html           # Patient heart health & FAQ guide
│   ├── podcast.html                # The Reboot Podcast
│   ├── book-appointment.html       # Full booking flow (OPD calendar, slots, .ics export)
│   ├── public/assets/images/       # Extracted WebP image assets
│   └── src/js/api-client.js        # Frontend API client (/api/*)
├── server/                         # Express backend
│   ├── index.js                    # Express app (API + serves built dist/ in production)
│   ├── config/db.js                # mysql2/promise pool (with memory fallback if DB not configured)
│   ├── database/
│   │   ├── schema.sql              # MySQL schema (hospitals, appointments, newsletter, podcast, blog)
│   │   └── init.js                 # Database initializer script (npm run db:init)
│   ├── routes/
│   │   ├── health.js               # GET /api/health
│   │   ├── appointments.js         # GET /api/appointments/availability, POST /api/appointments
│   │   └── newsletter.js           # POST /api/newsletter/subscribe
│   └── middleware/errorHandler.js  # API 404 & error handler
├── vite.config.js                  # Vite multi-page build + /api dev proxy
├── package.json
└── .env.example
```

## Quick Start (Local Development)

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment (optional for initial frontend/API testing):**
   ```bash
   cp .env.example .env
   ```
   > Note: If `DB_HOST` / `DB_NAME` / `DB_USER` are left blank, the Express backend automatically runs with an in-memory fallback store so all forms and endpoints work out of the box during development.
3. **Run frontend + backend together:**
   ```bash
   npm run dev
   ```
   - Frontend (Vite): `http://localhost:5173`
   - Backend API (Express): `http://localhost:3000` (proxied at `/api/*`)

## Connecting MySQL Database

1. Create a MySQL database (locally or inside **Hostinger hPanel -> Databases -> MySQL Databases**).
2. Update `.env` with your credentials:
   ```env
   NODE_ENV=production
   PORT=3000
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=your_mysql_user
   DB_PASSWORD=your_mysql_password
   DB_NAME=your_mysql_database
   ```
3. Initialize the tables and seed hospital records:
   ```bash
   npm run db:init
   ```
   Or import `server/database/schema.sql` directly via **phpMyAdmin** in Hostinger hPanel.

## Production Build & Run

```bash
npm run build
npm start
```

`npm run build` outputs the compiled multi-page frontend into `dist/`.
`npm start` launches `server/index.js`, which serves both `/api/*` and the built `dist/` site on `PORT`.

## Admin Dashboard & Visual CMS (`/admin`)

Open `http://localhost:5173/admin.html` (dev) or `https://yourdomain.com/admin` (production):

- **Overview & Appointments Manager**: View pending/confirmed requests, update booking statuses, and save coordinator notes.
- **Webflow-style Visual Page Editor**: 3-pane visual designer (Navigator tree + Responsive Live Canvas + Element & Style Inspector) supporting direct inline canvas text editing, link editing, image upload/swapping, and visibility toggles across all 7 pages.
- **SEO Manager**: Server-rendered meta titles, descriptions, canonical URLs, OpenGraph tags, robots directives, JSON-LD structured data, and live Google SERP preview.
- **Global Site Settings & Hospitals/OPD**: Manage header phone, branding, footer disclaimers, social URLs, Google Analytics 4 ID, and Apollo/Kauvery OPD schedules.
- **Newsletter & Media Library**: Export subscriber CSVs and upload images to `/uploads`.

Set your Admin credentials in `.env` before deploying:
```env
ADMIN_USERNAME=admin
ADMIN_PASSWORD=your-strong-password
ADMIN_SESSION_SECRET=your-64-char-random-secret
```

## API Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Server & MySQL connection status |
| `GET` | `/api/appointments/availability?hospital=apollo&date=YYYY-MM-DD` | Returns booked 30-min slots |
| `POST` | `/api/appointments` | Submits an appointment or callback request |
| `POST` | `/api/newsletter/subscribe` | Subscribes an email to the newsletter |
| `GET` | `/api/appointments` | Protected list endpoint (requires `ADMIN_API_KEY` + `x-admin-key` header) |

## Deploying via Git to Hostinger

### Option 1: Hostinger Node.js Web App / Cloud / VPS (Full Stack)
1. Push this repository to GitHub (`git add . && git commit -m "..." && git push origin main`).
2. In **Hostinger hPanel -> Websites -> Add Website -> Node.js Web App** (or connect Git repository on Cloud/VPS):
   - **Node version:** `20` or `22`
   - **Entry file:** `index.js` (also works with `server.js` or `server/index.js`)
   - **Build command:** `npm run build`
   - **Start command:** `npm start`
3. Create your MySQL database in **hPanel -> Databases**, import `server/database/schema.sql` in phpMyAdmin (or run `npm run db:init`), and add your `.env` variables in Hostinger's environment settings.

### Option 2: Static Frontend Only
If deploying only the frontend to static hosting, run `npm run build` and upload the contents of `dist/`.
