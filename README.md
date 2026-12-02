# Vaultify — Zero-Knowledge Password Manager

**Live URL:** https://vaultify-app.onrender.com

**Tagline:** *Your passwords. One secure vault.*

Vaultify is a full-stack, zero-knowledge password manager built with **React + Vite + TypeScript + Tailwind CSS + shadcn/ui + Motion** on the frontend and **Node.js + Express + Argon2id + built-in SQLite (`node:sqlite`)** on the backend, preserving the calm green visual identity, typography, and motion system of the Fernly dashboard.

---

## Security & Zero-Knowledge Architecture

Vaultify strictly separates **Account Authentication** from **Vault Encryption**:

1. **Account Login Password (Server Authentication)**
   - Used for `/api/auth/register` and `/api/auth/login`.
   - Hashed on the backend with **Argon2id** (`64 MiB` memory cost, `3` iterations).
   - Issues an `HttpOnly`, `SameSite` JWT session cookie.

2. **Master Password (Client-Side Vault Encryption)**
   - **Never sent to the server** and **never stored in plaintext or hash form**.
   - On setup, your browser generates a random 16-byte salt (`crypto.getRandomValues`) and derives a 256-bit `AES-GCM` key locally using **Argon2id** (`hash-wasm`).
   - An encrypted canary (`"VAULTIFY_CANARY_V1"`) + IV + KDF parameters are stored in the SQLite database so your browser can verify your Master Password locally on unlock without sending it to the backend.
   - Every credential (`websiteName`, `websiteUrl`, `username`, `email`, `password`, `category`, `notes`) is encrypted locally with **AES-256-GCM** and a fresh 12-byte random IV before leaving the browser.
   - **Honest Master Password Policy:** Because Vaultify never possesses your Master Password or decryption key, a forgotten Master Password cannot recover an encrypted vault. Account login passwords can be reset separately, while losing a Master Password requires wiping the unrecoverable ciphertext to start a new vault.

---

## Project Structure

```text
vaultify/
├── .env.example
├── .gitignore
├── package.json
├── README.md
├── client/
│   ├── components.json           # shadcn/ui configuration (@/components/ui)
│   ├── index.html
│   ├── vite.config.ts
│   └── src/
│       ├── components/
│       │   ├── ui/               # shadcn/ui + Fernly primitives + fernly-project-dashboard.tsx
│       │   ├── dashboard/        # StatCard, StrengthBarsCard, SecurityGaugeCard, QuickGeneratorCard
│       │   └── vault/            # CredentialModal, DeleteConfirmModal
│       ├── hooks/                # useAuth (vault key in memory), useTheme, useToast
│       ├── layouts/              # DashboardLayout (Sidebar, Header, AlertTray, Mobile TabBar)
│       ├── lib/                  # crypto.ts (Argon2id + AES-256-GCM + CSPRNG), passwordHealth.ts
│       ├── pages/                # AuthPages, OverviewPage, VaultPage, AddPasswordPage, GeneratorPage, SecurityCenterPage, PasswordHealthPage, SettingsPage, HelpSupportPage
│       ├── services/             # api.ts, authService.ts, vaultService.ts
│       └── types/                # vault.ts
└── server/
    ├── config/db.js              # Built-in SQLite (node:sqlite) database & schema setup
    ├── controllers/              # authController.js, vaultController.js
    ├── middleware/               # authMiddleware.js, errorMiddleware.js
    ├── models/                   # User.js, VaultItem.js
    ├── routes/                   # authRoutes.js, vaultRoutes.js
    ├── utils/                    # crypto.js (Argon2id), generateToken.js (JWT cookies)
    └── index.js
```

---

## Step-by-Step Installation Guide

### 1. Prerequisites
- **Node.js 22.5+** (tested on Node.js 26 — includes built-in `node:sqlite`, no external database required!)
- **npm 9+**

### 2. Install Dependencies
From the `vaultify/` root folder:
```bash
npm run install:all
```
*(On Windows PowerShell if script execution policy blocks `npm`, use `npm.cmd run install:all`.)*

### 3. Configure Environment Variables (Optional in Dev)
Copy `.env.example` to `.env` in the `vaultify/` root directory:
```bash
cp .env.example .env
```
Default `.env` values:
```env
PORT=5000
NODE_ENV=development
SQLITE_PATH=./server/data/vaultify.db
JWT_SECRET=your_64_char_random_hex_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```
Generate a strong `JWT_SECRET` with:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 4. Run the Application Locally
Start both the Express backend (`http://localhost:5000`) and Vite frontend (`http://localhost:5173`) concurrently:
```bash
npm run dev
```
The SQLite database (`server/data/vaultify.db`) is created automatically on first startup — no external database setup needed.

Open `http://localhost:5173` in your browser:
1. Click **Create one** to register your account (Step 1: account login password).
2. Create your **Master Password** (Step 2: derives your local AES-256-GCM encryption key).
3. Start adding encrypted passwords, generating CSPRNG passwords, and inspecting real-time health analytics!

---

## Production Deployment Checklist
- Set `NODE_ENV=production` and a strong `JWT_SECRET` in your server environment.
- Serve the frontend over **HTTPS** (`Web Crypto API` and `Secure` cookies require HTTPS in production; `localhost` is exempt during local development).
- Set `CLIENT_URL` to your exact production frontend domain.
- Build the frontend bundle with `npm run build` (outputs to `client/dist/`).
- Start the Express API with `npm start`.
