# Rider Management System – Frontend

This folder contains the frontend of the Rider Management System, built with **Angular 16**, **TypeScript 5.1**, and **Tailwind CSS**. It provides the interface for managing riders, orders, and user account settings.

> **Upgrade Note:** This project was migrated from **Angular 14 (`14.2.x`)** to **Angular 16 (`16.2.x`)**. See the [Angular 14 to Angular 16 Upgrade Documentation](#angular-14-to-angular-16-upgrade-documentation) section below for the complete list of commands executed, dependency changes, compatibility updates, and issues resolved.

---

## Tech Stack

| Technology | Version | Purpose |
|---|---|---|
| Angular | `^16.2.12` | Frontend framework |
| Angular CLI | `~16.2.16` | Build, serve, and migration tooling |
| TypeScript | `~5.1.3` (`5.1.6`) | Application language and type checking |
| Node.js | `18.x LTS` (`>=18.10.0`) | JavaScript runtime |
| Zone.js | `~0.13.3` | Change detection execution context |
| RxJS | `~7.5.0` (`7.5.7`) | Reactive streams and asynchronous operations |
| Tailwind CSS | `^3.4.17` | Styling and responsive layouts |
| Lucide Angular | `^1.0.0` | Icon components |
| Ngx-Toastr | `^17.0.2` | Toast notifications (Angular 16 release) |
| Jasmine & Karma | `~4.3.0` / `~6.4.0` | Unit testing |

The full dependency list is available in `package.json`.

---

## Angular 16 Compatibility Requirements

Make sure your local development machine satisfies Angular 16's supported version ranges:

| Tool / Package | Supported by Angular 16 | Used in This Project |
|---|---|---|
| **Node.js** | `^16.14.0` or `>=18.10.0` *(Node 14 is dropped)* | **Node.js 18 LTS** (`v18.13.0` / `v18.19+`) |
| **TypeScript** | `>=4.9.3 <5.2.0` | **`~5.1.3`** |
| **Zone.js** | `~0.13.0` | **`~0.13.3`** |
| **RxJS** | `^6.5.3` or `^7.4.0` | **`~7.5.0`** |

---

## Project Structure

```text
frontend/
├── src/
│   ├── app/
│   │   ├── core/          # Functional guards, HTTP interceptors, models and API services
│   │   ├── features/      # Auth, Dashboard, Riders, Orders and Settings modules/components
│   │   ├── layout/        # Header, Sidebar and main application shell
│   │   ├── shared/        # Reusable standalone UI components, dialogs and utilities
│   │   ├── app-routing.module.ts
│   │   └── app.module.ts
│   ├── environments/      # Development and production environment files
│   ├── main.ts            # Application bootstrap entry point
│   └── styles.css         # Global styles and Tailwind CSS directives
├── angular.json           # Angular CLI build, serve, test and polyfill configuration
├── karma.conf.js          # Karma unit test runner configuration
├── package.json
├── package-lock.json
├── proxy.conf.json
├── tailwind.config.js
├── tsconfig.app.json
├── tsconfig.json          # ES2022 + TypeScript 5.1 compiler configuration
└── tsconfig.spec.json
```

---

## Prerequisites & Node.js Setup

### Required Tools

- **Node.js 18 LTS** (`v18.13.0` or newer `18.x` recommended; `v16.14.0+` is also supported).
- **npm** (bundled with Node.js).
- **Git**.

Verify installed versions:

```bash
node -v
npm -v
```

### Installing / Switching Node.js on Windows (NVM)

If you already have **Node.js `18.10.0+`** active, skip to [Local Setup & Running the Project](#local-setup--running-the-project).

1. Download and install **NVM for Windows** from the [official releases page](https://github.com/coreybutler/nvm-windows/releases) (uninstall any standalone Node.js install first to prevent `PATH` conflicts).
2. Reopen PowerShell or Command Prompt and verify NVM:
   ```powershell
   nvm version
   ```
3. Install and activate Node.js 18 LTS:
   ```powershell
   nvm install 18.19.1
   nvm use 18.19.1
   ```
   *(If `18.13.0` is already installed on your machine, run `nvm use 18.13.0`.)*
4. Confirm the active runtime:
   ```powershell
   node -v
   npm -v
   ```
   *(Run the terminal as **Administrator** if `nvm use` reports a symlink permission error.)*

---

## Local Setup & Running the Project

### 1. Navigate to the frontend directory

```bash
cd frontend
```

### 2. Install project dependencies

```bash
npm ci
```

*(Or use `npm install` when updating packages.)*

### 3. Verify backend API URL

Check `src/environments/environment.ts` and ensure `apiUrl` points to your running Flask backend:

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

Open `http://localhost:4200/` in your browser. Press `Ctrl + C` to stop the server.

### 5. Build for production

```bash
npm run build
```

Production bundles are emitted to `dist/frontend/`.

---

## Angular 14 to Angular 16 Upgrade Documentation

This section records the complete upgrade history from **Angular 14 (`14.2.x`)** to **Angular 16 (`16.2.x`)** so the process can be easily audited, understood, and reproduced for future upgrades.

### 1. Upgrade Strategy

Angular CLI migration schematics are designed to run **one major version at a time**. Jumping directly across multiple major versions (`14 → 16`) skips intermediate configuration migrations. Therefore, the upgrade was executed sequentially in two phases:

1. **Phase 1:** Angular `14.2` → Angular `15.2` (verified build and committed checkpoint).
2. **Phase 2:** Angular `15.2` → Angular `16.2` + third-party dependency, TypeScript `5.1`, configuration, and functional guard alignment.

---

### 2. Commands Followed

```bash
# 1. Verify clean Git working directory and switch to Node.js 18 LTS
git status
nvm use 18.13.0
node -v
npm -v

# 2. Phase 1: Upgrade Angular 14 -> Angular 15
npx @angular/cli@15 update @angular/core@15 @angular/cli@15
npm run build
git add .
git commit -m "chore: upgrade Angular from version 14 to 15"

# 3. Phase 2: Upgrade Angular 15 -> Angular 16
npx @angular/cli@16 update @angular/core@16 @angular/cli@16

# 4. Align TypeScript 5.1, Angular 16 compatible ngx-toastr, and Node 18 types
npm install ngx-toastr@^17.0.0 typescript@~5.1.3
npm install --save-dev @types/node@^18.19.130

# 5. Remove obsolete Angular 14 polyfill and Karma bootstrap files
# (after migrating angular.json and tsconfig files to array-based polyfills)
rm src/polyfills.ts src/test.ts

# 6. Verify CLI version, test spec compilation, and production bundle build
npx ng version
npx tsc -p tsconfig.spec.json --noEmit
npm run build

# 7. Commit completed Angular 16 migration
git add .
git commit -m "chore: upgrade frontend project from Angular 14 to Angular 16"
```

---

### 3. Dependency Changes (`Angular 14` → `Angular 15` → `Angular 16`)

| Package | Angular 14 (Before) | Angular 15 (Step 1) | Angular 16 (Final) | Notes |
|---|---|---|---|---|
| `@angular/core` | `^14.2.0` | `^15.2.10` | `^16.2.12` | Core framework |
| `@angular/common` | `^14.2.0` | `^15.2.10` | `^16.2.12` | Common directives, pipes & `HttpClient` |
| `@angular/compiler` | `^14.2.0` | `^15.2.10` | `^16.2.12` | Template compiler |
| `@angular/forms` | `^14.2.0` | `^15.2.10` | `^16.2.12` | Reactive & template-driven forms |
| `@angular/platform-browser` | `^14.2.0` | `^15.2.10` | `^16.2.12` | Browser DOM bindings |
| `@angular/platform-browser-dynamic` | `^14.2.0` | `^15.2.10` | `^16.2.12` | Dynamic module bootstrapping |
| `@angular/router` | `^14.2.0` | `^15.2.10` | `^16.2.12` | Routing & functional `CanActivateFn` |
| `@angular/animations` | `^14.3.0` | `^15.2.10` | `^16.2.12` | Browser animations (used by Toastr) |
| `@angular/cli` *(dev)* | `~14.2.13` | `~15.2.11` | `~16.2.16` | Angular CLI |
| `@angular-devkit/build-angular` *(dev)* | `^14.2.13` | `^15.2.11` | `^16.2.16` | Webpack / Angular build system |
| `@angular/compiler-cli` *(dev)* | `^14.2.0` | `^15.2.10` | `^16.2.12` | Ahead-of-Time (AoT) Ivy compiler |
| `typescript` *(dev)* | `~4.7.2` | `~4.9.5` | `~5.1.3` (`5.1.6`) | Upgraded within v16's `>=4.9.3 <5.2.0` range |
| `zone.js` | `~0.11.4` | `~0.11.4` | `~0.13.3` | Required peer dependency (`~0.13.0`) for Angular 16 |
| `ngx-toastr` | `^15.2.2` | `^15.2.2` | `^17.0.2` | Upgraded to official Angular 16 compatible version |
| `@types/node` *(dev)* | `^16.18.126` | `^16.18.126` | `^18.19.130` | Aligned with Node.js 18 LTS runtime |
| `rxjs` | `~7.5.0` | `~7.5.0` | `~7.5.0` (`7.5.7`) | Already within Angular 16's `^7.4.0` range |
| `lucide-angular` | `^1.0.0` | `^1.0.0` | `^1.0.0` | Ships Ivy `fesm2020` bundles; supports Angular 13–21 |
| `tailwindcss` *(dev)* | `^3.4.17` | `^3.4.17` | `^3.4.17` | Compatible without changes |

---

### 4. Compatibility & Configuration Updates

1. **Node.js Runtime Update (`v16.20.2` → `v18.13.0` LTS)**
   - Angular 16 dropped Node.js 14 support and requires `^16.14.0 || >=18.10.0`. Switched active development environment to **Node.js 18 LTS** (`v18.13.0`), which has active LTS support and works across both migration steps.
2. **TypeScript & `ES2022` Compiler Settings (`tsconfig.json`)**
   - Updated `"target"`, `"module"`, and `"lib"` from `"es2020"` to `"ES2022"`.
   - Added `"useDefineForClassFields": false` so class field initialization order remains compatible with Angular's `@Input()` decorators and constructor dependency injection.
   - Kept `"experimentalDecorators": true` (required for Angular decorators in TypeScript 5.x).
3. **Polyfills & Unit Test Entry Modernization (`angular.json`, `tsconfig.app.json`, `tsconfig.spec.json`)**
   - Replaced `"polyfills": "src/polyfills.ts"` in `angular.json` (`build.options`) with `"polyfills": ["zone.js"]`.
   - Replaced `"main": "src/test.ts"` and `"polyfills": "src/polyfills.ts"` in `angular.json` (`test.options`) with `"polyfills": ["zone.js", "zone.js/testing"]`.
   - Removed references to `src/polyfills.ts` and `src/test.ts` from `tsconfig.app.json` and `tsconfig.spec.json`, and deleted both obsolete boilerplate files along with `.browserslistrc` (Angular 15+ uses default baseline browser targets).
4. **Functional Route Guard Migration (`src/app/core/guards/auth.guard.ts` & `src/app/app-routing.module.ts`)**
   - Migrated the class-based `AuthGuard` (`implements CanActivate`) to Angular 16's functional `CanActivateFn` (`export const authGuard: CanActivateFn`) using `inject(AuthService)` and `inject(Router)`.
   - Updated `canActivate: [authGuard]` in `src/app/app-routing.module.ts` and removed unused eager component imports on lazy-loaded routes.
5. **Ivy Partial Compilation & Removal of `ngcc`**
   - Angular 16 completely removed the Angular Compatibility Compiler (`ngcc`), meaning legacy View Engine libraries can no longer compile. Verified that all third-party UI libraries (`lucide-angular@^1.0.0` and `ngx-toastr@^17.0.2`) ship Ivy partial-compilation `.mjs` bundles.

---

### 5. Issues Encountered & Resolved During the Upgrade

| # | Issue Encountered | Cause | Resolution Applied |
|---|---|---|---|
| **1** | **Direct `14 → 16` upgrade blocked by Angular CLI** | `ng update` does not allow skipping major versions because v15 workspace migrations (such as `tsconfig` `ES2022` updates and `test.ts` `require.context` removal) would be missed. | Performed a two-stage upgrade: ran `14 → 15` first, verified `npm run build`, committed changes, and then ran `15 → 16`. |
| **2** | **`ng update` aborted when uncommitted files existed** | Angular CLI enforces a clean Git working tree before running migration schematics. | Committed intermediate changes cleanly at each milestone before running the next `ng update` command. |
| **3** | **Deprecated `CanActivate` class guard in `auth.guard.ts`** | Angular 16 deprecated class-based router guard interfaces; the v16 migration stripped `implements CanActivate` from `AuthGuard`, leaving an untyped class guard in `app-routing.module.ts`. | Refactored `AuthGuard` into `export const authGuard: CanActivateFn` using `inject()` and updated `canActivate: [authGuard]` in `app-routing.module.ts`, preserving identical auth check and `/login` redirect behavior. |
| **4** | **TypeScript version ceiling (`<5.2.0`) & `ES2022` class fields** | Installing `typescript@latest` installs TS `5.2+`, causing `ERESOLVE` / `@angular/compiler-cli@16` errors (`>=4.9.3 <5.2.0`). Also, `target: "ES2022"` enables `useDefineForClassFields: true` by default in TS, which can break Angular property initializers referencing injected services. | Pinned `typescript` to `~5.1.3` (`5.1.6`) and explicitly configured `"useDefineForClassFields": false` in `tsconfig.json`. |
| **5** | **Outdated `ngx-toastr` (`v15`) and `@types/node` (`v16`)** | `ngx-toastr@^15.2.2` targeted Angular 14/15 and `@types/node@^16.18.126` targeted Node 16. | Upgraded `ngx-toastr` to `^17.0.2` (official Angular 16 version) and `@types/node` to `^18.19.130` with zero breaking API changes in `CustomToastService`. |
| **6** | **Redundant `src/test.ts` and `src/polyfills.ts` after CLI schematic** | The Angular 15 schematic removed Webpack's `require.context` from `src/test.ts`, leaving legacy polyfill/test entry files wired into `angular.json` and `tsconfig.*.json`. | Migrated `angular.json` to array-based `polyfills` (`["zone.js"]` and `["zone.js", "zone.js/testing"]`), cleaned up `tsconfig.app.json` and `tsconfig.spec.json`, and removed `src/polyfills.ts` and `src/test.ts`. |
| **7** | **Initial bundle budget warning (`524.83 kB` vs `500 kB` warning threshold)** | Angular 16 `fesm2022` output plus `ngx-toastr` and `lucide-angular` icons slightly exceeds the default `500 kB` warning threshold (`135.28 kB` estimated transfer size, well below the `1 MB` error budget). | Verified non-blocking warning (`ng build` succeeds with exit code `0`) and removed unused top-level imports in `app-routing.module.ts`. |

---

### 6. Post-Upgrade Verification

The upgraded Angular 16 workspace was verified with the following checks:

- `npx ng version` — Confirmed Angular `16.2.12`, Angular CLI `16.2.16`, TypeScript `5.1.6`, RxJS `7.5.7`, Zone.js `0.13.3`, and Node `18.13.0`.
- `npx tsc -p tsconfig.spec.json --noEmit` — Confirmed all unit test specifications compile cleanly under TypeScript `5.1` without `src/test.ts`.
- `npm run build` — Confirmed clean AoT production bundle generation in `dist/frontend/`.

---

## Common Setup Issues & Troubleshooting

### 1. Node.js Version Error (`Unsupported engine` or CLI failure)
- Run `node -v` and confirm **Node `18.10.0+`** (recommended) or **`16.14.0+`** is active.
- Node 14 will fail to run Angular 16 CLI. Switch versions with:
  ```bash
  nvm use 18.13.0
  ```

### 2. TypeScript or Peer Dependency (`ERESOLVE`) Errors
- Angular 16 strictly requires **TypeScript `>=4.9.3 <5.2.0`**. Do **not** run `npm install typescript@latest`.
- Use `npm ci` to install the exact validated dependency tree from `package-lock.json`.

### 3. API or CORS Errors
- Confirm the Flask backend is running at the `apiUrl` configured in `src/environments/environment.ts`.
- Ensure CORS allows `http://localhost:4200` with credentials (`withCredentials: true`) and CSRF headers (`X-CSRF-TOKEN`).

---

For backend setup, database configuration, and API documentation, refer to `backend/README.md`.
