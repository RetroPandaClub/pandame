# PandaMe

PandaMe is a SvelteKit frontend for the standalone **Escrow** Rust
canister at
[`AntonioVentilii/escrow`](https://github.com/AntonioVentilii/escrow)
(checked out locally as `../escrow/`; mainnet
`umxj5-niaaa-aaaae-af2sq-cai`). A payer locks funds for a known
counterparty, or shares a tip link that anyone can claim, and can reclaim
a tip that expires unclaimed. When the two parties of a deal
disagree, a panel of arbitrators decides. Everything runs from one Internet
Identity session. The UI is a mobile-first "phone frame" (at most 420 px
wide, centred on tablet and desktop).

## 📖 Project Guidelines & AI Agent Docs

This project follows strict development patterns. AI agents (Claude Code,
Cursor, Copilot, Codex, …) and humans should start at the canonical
entry point:

- **[AGENTS.md](./AGENTS.md)**: universal entry for every AI agent; it
  links the shared
  [code standard](./docs/ai/code-standard.md).
- **[CLAUDE.md](./CLAUDE.md)**: a pointer to AGENTS.md for Claude Code.
- **[docs/ai/](./docs/ai/README.md)**: long-form documentation (governance,
  PR and CI, frontend structure, patterns, reusability catalog, a11y,
  testing, workflows, the profiles canister).
- **[.agents/workflows/deployment.md](./.agents/workflows/deployment.md)**:
  local and production deployment runbook.

## ⚙️ What's inside

- **Home** (`/`): a welcome screen when signed out, and a chat that leads to
  creating or finding a deal when signed in.
- **Create a deal** (`/deals/new`): Pay or Receive, counterparty, amount,
  expiry, size of the arbitration panel and what happens at expiry, with a
  summary of the deposit and its fees. The app approves the deposit on the ledger
  (`icrc2_approve`), then `create_deal` pulls it.
- **Transactions** (`/transactions`): Pending, Active and Disputed tabs with
  the actions each deal is waiting for. **History** (`/history`) lists every
  deal with a filter.
- **Deal** (`/deals/[deal_id]`): amount, deadlines, consents, signatures and
  the actions open to the viewer.
- **Dispute** (`/deals/[deal_id]/dispute`): open a dispute, submit evidence,
  agree on an outcome, vote as an arbitrator, finalize.
- **Tips**: a deal without a recipient gets a claim code. The app shows it as
  a QR code and a link to `/claim/{deal_id}?code={claim_code}`, where the
  recipient claims it with `accept_deal` after signing in.
- **Profile** (`/profile`): username, name, surname and avatar, stored in the
  profiles canister of this repository ([`src/profiles/`](./src/profiles/)).
  `/profile/wallet` shows the balance, `/profile/arbitrator` the arbitrator's
  record and disputes, `/profile/admin` the controller-only tools.
- **Settlement token**: ICP under `npm run dev`, and TESTICP, a test token
  with a faucet, in every deployed build. Its symbol, decimals and fee are
  read from the ledger.
- **Theming**: colours are CSS variables in [`src/app.css`](./src/app.css).
  Only the light theme ships today.
- **i18n**: typed keys generated from `src/lib/i18n/en.json` with
  `npm run i18n`. English is the only language today.

## 🛠️ Technology Stack

- **Frontend**: [SvelteKit](https://kit.svelte.dev/) with
  **Svelte 5 (Runes)**.
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/) with a
  purple-and-green brand palette + Poppins + a modular type scale,
  declared via `@theme` in [`src/app.css`](./src/app.css). All
  brand-aware colours are wired through CSS variables on
  `[data-theme]` so dark mode is a one-file swap.
- **Auth**: [Internet Identity](https://id.ai/) via
  [`@icp-sdk/auth`](https://www.npmjs.com/package/@icp-sdk/auth).
- **IC client**: [`@icp-sdk/core`](https://github.com/dfinity/icp-js-core),
  [`@icp-sdk/canisters`](https://github.com/dfinity/icp-js-canisters)
  (ICRC-1 and ICRC-2 ledgers) and `@dfinity/utils`.
- **Bindings**: `@icp-sdk/bindgen`, driven by `npm run did`.
- **E2E**: [Playwright](https://playwright.dev/) on desktop, mobile and
  tablet browsers.
- **Unit tests**: [Vitest](https://vitest.dev/) + jsdom.
- **QR rendering**: [`qrcode`](https://www.npmjs.com/package/qrcode).

## 📦 Project Structure

```
src/
├── routes/          SvelteKit pages
├── lib/             App code, one folder per layer
├── declarations/    Generated Candid bindings
├── profiles/        The profiles canister (Rust)
└── app.css          Theme tokens
```

Every folder, and where new code goes, is in
[`docs/ai/frontend/structure.md`](./docs/ai/frontend/structure.md).

Path aliases (declared in the `kit` options of [`vite.config.ts`](./vite.config.ts),
which SvelteKit passes to Vite and TypeScript):

- `$lib` → `src/lib` (default SvelteKit)
- `$declarations` → `src/declarations`
- `$routes` → `src/routes`
- `$root` → repo root

## 🏁 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/), at the version pinned in
  [`.node-version`](./.node-version).
- A Rust toolchain (`rustup target add wasm32-unknown-unknown`), for the
  profiles canister, and for building the upstream escrow canister into a
  local network.
- The [`dfx`](https://internetcomputer.org/docs/current/developer-docs/setup/install/)
  CLI, required only the first time you set up a local network, to deploy
  the upstream escrow canister into it. See
  [`.agents/workflows/deployment.md`](./.agents/workflows/deployment.md).

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/RetroPandaClub/pandame.git
   cd pandame
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

### Local development

The local network is a self-contained replica started by `icp`; it does not
reach mainnet. The escrow canister is not part of it, so the first setup also
builds it from [`../escrow/`](https://github.com/AntonioVentilii/escrow).

```bash
npx icp network start -d   # the local network, on port 5987
npm run dev:setup          # first run: build and deploy the escrow canister
npm run deploy:local       # deploy the frontend and the profiles canister
npm run dev                # the app on http://localhost:5173
```

`dev:setup` writes the escrow canister ID to `.env.local`. The ID of the
profiles canister is printed by `deploy:local`: add it there as
`VITE_PROFILES_CANISTER_ID`. The dev server reads it from there; the copy
deployed on the local network was built without it, so run `deploy:local`
again if you want to use that one. The full runbook, test tokens and
troubleshooting included, is
[`.agents/workflows/deployment.md`](./.agents/workflows/deployment.md).

> Don't run `dfx start`: a second replica breaks the `/api` proxy. `dfx` is
> only used to deploy the escrow canister into the local network.

### Quality gates

Before opening a PR:

```bash
npm run format    # prettier --write + eslint --fix
npm run lint      # prettier --check + eslint
npm run check     # svelte-check
npm run quality   # = format && lint, in one shot
npm run test      # vitest
npm run e2e       # playwright
```

## 🧞 Common Commands

| Command                    | Action                                                                                      |
| :------------------------- | :------------------------------------------------------------------------------------------ |
| `npm install`              | Install dependencies                                                                        |
| `npm run dev`              | Start the dev server at `http://localhost:5173`                                             |
| `npx icp network start -d` | Start the local network on port 5987                                                        |
| `npm run dev:setup`        | Build & deploy the upstream escrow canister into the local network (first-time local setup) |
| `npm run build`            | Type-check and build the production site to `./build/`                                      |
| `npm run preview`          | Preview the production build locally                                                        |
| `npm run check`            | Run `svelte-check`                                                                          |
| `npm run quality`          | Run `format` then `lint` in one shot                                                        |
| `npm run test`             | Run the Vitest unit tests                                                                   |
| `npm run e2e`              | Run the Playwright E2E suite                                                                |
| `npm run did`              | Re-pull `escrow.did` from upstream and regenerate TS bindings                               |
| `npm run i18n`             | Regenerate the typed i18n dictionary                                                        |
| `npm run deploy:assets`    | Build and publish the frontend (needs `Commit`)                                             |
| `npm run deploy:profiles`  | Upgrade the profiles canister (controllers only)                                            |
| `npm run deploy`           | Deploy both canisters, including settings (controllers only)                                |
| `npm run deploy:local`     | Deploy both canisters to the local network (`--mode skylab` build)                          |

## 🚀 Deploy

Routine releases publish the frontend with `npm run deploy:assets` (`icp sync`)
and upgrade the profiles canister with `npm run deploy:profiles`. The frontend
is the asset canister `wqhtf-fqaaa-aaaal-amssq-cai`; profiles live in `uoa62-6aaaa-aaaai-aye4q-cai`. IDs are mapped in
[`.icp/data/mappings/ic.ids.json`](./.icp/data/mappings/ic.ids.json), which is
committed on purpose. See
[`.agents/workflows/deployment.md`](./.agents/workflows/deployment.md)
for the full local + CI deploy runbook.

Production releases go through release-please: merging the
`chore(release): vX.Y.Z` PR tags the version, publishes the GitHub Release
and deploys it with `deploy.yml`.

## ✨ Links & Resources

- [Escrow canister docs](https://github.com/AntonioVentilii/escrow/blob/main/src/escrow/README.md):
  deal lifecycle, ICRC-7 NFT views, scaling roadmap.
- [Tip flow walkthrough](https://github.com/AntonioVentilii/escrow/blob/main/TIPS.md): sequence diagrams for
  the share-link flow.
- [SvelteKit documentation](https://kit.svelte.dev/)
- [Tailwind CSS documentation](https://tailwindcss.com/)
- Discuss on [Discord](https://discord.gg/wHZ57Z2RAG) or
  [OpenChat](https://oc.app/community/vxgpi-nqaaa-aaaar-ar4lq-cai/?ref=xanzv-uaaaa-aaaaf-aneba-cai).
