# Rider Management System – Frontend

This folder contains the frontend of the Rider Management System. The application is built with **Angular 16**, **TypeScript 5.1**, and **Tailwind CSS**. It provides the interface for managing riders, orders, and user settings.

## Tech Stack

| Technology | Version | Purpose |
|---|---|---|
| Angular | `^16.2.12` | Frontend framework |
| Angular CLI | `~16.2.16` | Build, serve, and scaffolding tool |
| TypeScript | `~5.1.3` | Application development |
| Node.js | `18.x LTS` (`>=18.10.0`) | JavaScript runtime |
| Zone.js | `~0.13.3` | Change detection execution context |
| RxJS | `~7.5.0` | Asynchronous operations and Observables |
| Tailwind CSS | `^3.4.17` | Styling and responsive layouts |
| Lucide Angular | `^1.0.0` | Icons |
| Ngx-Toastr | `^17.0.2` | Toast notifications (Angular 16 compatible) |
| Jasmine and Karma | `~4.3.0` / `~6.4.0` | Unit testing |

The complete dependency list and exact version details are available in `package.json`.

---

## Angular 16 Compatibility Requirements

Before setting up the project, make sure your environment matches Angular 16's supported versions:

| Tool / Package | Supported Versions for Angular 16 | Recommended for This Project |
|---|---|---|
| **Node.js** | `^16.14.0` or `>=18.10.0` *(Node 14 is not supported)* | **Node.js 18 LTS** (e.g., `v18.13.0` or `v18.19+`) |
| **TypeScript** | `>=4.9.3 <5.2.0` | **`~5.1.3`** (`5.1.x`) |
| **Zone.js** | `~0.13.0` | **`~0.13.3`** |
| **RxJS** | `^6.5.3` or `^7.4.0` | **`~7.5.0`** |

---

## Project Structure

```text
frontend/
├── src/
│   ├── app/
│   │   ├── core/          # Functional guards, interceptors, models and API services
│   │   ├── features/      # Auth, Dashboard, Riders, Orders and Settings
│   │   ├── layout/        # Header, Sidebar and application layout
│   │   ├── shared/        # Reusable standalone components and dialogs
│   │   ├── app-routing.module.ts
│   │   └── app.module.ts
│   ├── environments/      # Local and production environment configurations
│   ├── main.ts            # Application entry point
│   └── styles.css         # Global styles and Tailwind directives
├── angular.json           # Angular CLI build, serve, test, and polyfill config
├── package.json
├── package-lock.json
├── proxy.conf.json
├── tailwind.config.js
└── tsconfig.json          # ES2022 + TypeScript 5.1 configuration
```

---

## Prerequisites

Make sure the following tools are installed:

- **Node.js 18 LTS** (`v18.13.0` or newer `18.x` recommended; `v16.14.0+` also works).
- **npm** (included with Node.js).
- **Git**.

Check your installed versions:

```bash
node -v
npm -v
```

## Node.js Version Setup (Windows with NVM)

If you already have **Node.js `18.10.0+`** installed, you can skip this section.

1. If you have a standalone Node.js installation, uninstall it first to avoid `PATH` conflicts.
2. Download and install **NVM for Windows** from the [official releases page](https://github.com/coreybutler/nvm-windows/releases).
3. Close and reopen Command Prompt or PowerShell.
4. Confirm NVM is installed:
   ```powershell
   nvm version
   ```
5. Install and activate Node.js 18 LTS (for example `18.13.0` or `18.19.1`):
   ```powershell
   nvm install 18.19.1
   nvm use 18.19.1
   ```
   *(If you already have `18.13.0` installed, simply run `nvm use 18.13.0`.)*
6. Verify the active versions:
   ```powershell
   node -v
   npm -v
   ```
   If `nvm use` gives a permission error on Windows, run the terminal as **Administrator**.

---

## Local Setup & Running the Project

### 1. Navigate to the frontend folder

```bash
cd frontend
```

### 2. Install dependencies

```bash
npm install
```

Or, to install the exact locked dependency versions from `package-lock.json`:

```bash
npm ci
```

### 3. Configure the backend API URL

Open `src/environments/environment.ts` and make sure `apiUrl` points to your running Flask backend:

```typescript
export const environment = {
  production: false,
  apiUrl: 'http://localhost:5000/api'
};
```

### 4. Start the development server

```bash
npm start
```

*(Or run `npx ng serve` directly.)*

Once compiled, open `http://localhost:4200/` in your browser. Press `Ctrl + C` to stop the server.

### 5. Build for production

```bash
npm run build
```

The production build output is generated inside `dist/frontend/`.

---

## How This Project Was Upgraded (Angular 14 → Angular 16)

Angular recommends upgrading **one major version at a time** (`14 → 15 → 16`) rather than skipping versions, so that Angular CLI migration schematics can automatically update configuration files and code at each step.

### Step 1: Switch to a Supported Node.js Version

Ensure a clean Git working directory and activate **Node.js 18 LTS** (`>=18.10.0`), which supports Angular 14.2, 15, and 16:

```bash
git status
nvm use 18.13.0
node -v
```

### Step 2: Upgrade from Angular 14 to Angular 15

```bash
npx @angular/cli@15 update @angular/core@15 @angular/cli@15
npm run build
git add .
git commit -m "chore: upgrade Angular from version 14 to 15"
```

### Step 3: Upgrade from Angular 15 to Angular 16

```bash
npx @angular/cli@16 update @angular/core@16 @angular/cli@16
```

### Step 4: Update Supporting Packages for Angular 16

Align TypeScript (`5.1.x`), Node type definitions, and `ngx-toastr` (`v17` for Angular 16):

```bash
npm install ngx-toastr@^17.0.0 typescript@~5.1.3
npm install --save-dev @types/node@^18.19.0
npm run build
```

### Key Changes Applied During the Upgrade

- **Packages Updated:** `@angular/*` to `^16.2.12`, `@angular/cli` to `~16.2.16`, `zone.js` to `~0.13.3`, `typescript` to `~5.1.3`, and `ngx-toastr` to `^17.0.2`.
- **TypeScript & ES2022 Config (`tsconfig.json`):** Updated `target`, `module`, and `lib` to `ES2022` with `"useDefineForClassFields": false` and `"experimentalDecorators": true`.
- **Simplified Polyfills & Test Setup (`angular.json`):** Replaced the legacy `src/polyfills.ts` and `src/test.ts` files with Angular 16's built-in `"polyfills": ["zone.js"]` (and `["zone.js", "zone.js/testing"]` for Karma tests).
- **Functional Route Guard (`src/app/core/guards/auth.guard.ts`):** Migrated the deprecated class-based `CanActivate` guard to Angular 16's `CanActivateFn` using `inject()`.

---

## Common Issues & Troubleshooting

### 1. Node.js Version Error (`Unsupported engine` or CLI crash)
- Run `node -v` and confirm you are using **Node `18.10.0+`** (recommended) or **`16.14.0+`**.
- Node 14 is **not supported** in Angular 16. Switch using:
  ```bash
  nvm use 18.13.0
  ```
- Close and reopen your terminal if the Node version does not update immediately.

### 2. TypeScript Version or `ERESOLVE` Dependency Conflicts
- Angular 16 strictly requires **TypeScript `>=4.9.3 <5.2.0`**. Do **not** install `typescript@latest` (TypeScript `5.2+` will fail compilation on Angular 16).
- Always run `npm ci` or `npm install` using the versions specified in `package.json`.

### 3. API or CORS Errors
- Make sure the Flask backend server is running before testing login, orders, or riders.
- Verify `apiUrl` in `src/environments/environment.ts`.
- Confirm the backend allows requests from `http://localhost:4200` and that cookies/CSRF headers are enabled.

---

For backend installation, database configuration, and API documentation, refer to `backend/README.md`.
