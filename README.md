# Bola 8

**Guess what happens in your country.** Niche, local guessing markets ("adivinanzas") for Venezuela, Colombia and
Argentina, on Solana devnet via pm-AMM. Test money only.

**Track:** Prediction markets — tools for creating markets + a new market design: one country, one local niche
(Venezuela's power cuts and Christmas, Colombia's TRM and football, Argentina's dollar and inflation).
**Real user and problem:** people in LatAm already bet among friends on local things ("¿se va la luz en Nochebuena?")
that no global market lists. Bola 8 lets anyone open that market in a minute and lets the neighbourhood trade it.
**Why Solana:** a market costs ~0.028 SOL to open and a trade confirms in about a second for cents, which is what makes
tiny local markets viable; pm-AMM always quotes YES/NO with no order book or counterparty waiting.

## What it is

Pick your country on the map, see its local markets, and guess what you know. Three countries are in scope: Venezuela (VE), Colombia (CO) and Argentina (AR).

- Anyone can create a local prediction for their country.
- Anyone can buy YES or NO shares.
- The market creator resolves it, citing a source in the on-chain record.
- Winners claim their payout.

## Demo flow

1. Open the app at `/` and pick a country on the world map (or go straight to `/pais/CO`).
2. Inside the country page, open a market or hit **"+ Crear adivinanza en …"**.
3. Optionally hit **"Conectar billetera"** (Phantom, Solflare or any Wallet Standard wallet set to devnet); otherwise a
   burner wallet signs for you.
4. Hit **"Adivinar SÍ 50¢"**: the trade sheet shows what you pay, what you receive, the fee and the new probability.
5. The creator resolves the market citing a source.
6. Winners claim their winnings.

## How it works

- **Your own wallet or a burner.** "Conectar billetera" uses `@solana/wallet-adapter` (Wallet Standard: Phantom,
  Solflare, Backpack…); every trade then asks for approval in the wallet. Low wallets get test funds from `/api/sponsor`.
- **Burner wallet in the browser (fallback).** On first load a keypair is created and kept in `localStorage`, then funded by the pm-AMM devnet faucet (mUSDC + a little SOL for fees); if the faucet is down (it returned HTTP 500 on demo day), `/api/sponsor` takes over. No wallet extension, no popups: the client signs directly. Devnet only.
- **`/api/sponsor`** gives each new burner 0.05 SOL (fees and rent) and 50 test mUSDC (to trade or seed a market) from the builder wallet. It is capped (per-wallet cooldown and a total demo cap) and needs the builder wallet only on the server.
- **Markets are pm-AMM markets.** Creation calls `createMarket` with the market name `"[CO] question"`, so a country's markets are identifiable by prefix.
- **`/api/mercados/[code]`** lists a country's markets server-side, with a cache and a rate limit, so the browser does not hammer the RPC.

## What is new during the hackathon

Everything in this repo was built during the hackathon, except: the pm-AMM SDK (MIT), the Natural Earth map data served by world-atlas (public domain), and the Next.js / React / Tailwind scaffold from create-next-app.

## Stack

- Next.js 16.5 (App Router) + React 19 + TypeScript
- Tailwind CSS 4
- `@solana/web3.js` 1.x, `@pm-amm/sdk`, `@anchor-lang/core`
- `world-atlas` + `d3-geo` + `topojson-client` for the world map

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Then open http://localhost:3000.

## Environment variables

| Variable | Scope | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Public (browser) | App URL; used in links and as the API CORS origin. |
| `NEXT_PUBLIC_SOLANA_RPC` | Public (browser) | Solana RPC endpoint. Defaults to the public devnet RPC. |
| `SOLANA_RPC_URL` | Server only | Hackathon devnet RPC (Helius / OrbitFlare) with a key. |
| `BUILDER_WALLET_JSON` | Server only, **secret** | Devnet wallet that sponsors 0.05 SOL + 50 mUSDC per burner. On Vercel set it as a secret env var. |

Public variables reach the browser. Never put a keyed RPC URL or a secret in a `NEXT_PUBLIC_` variable.

## Security notes

- No keys in the client: the only client-side key is the disposable devnet burner, stored in `localStorage`.
- The builder wallet is used only as a server secret (never imported by client code).
- The sponsor endpoint and the markets API are rate limited.
- The Content-Security-Policy is report-only, so the demo cannot break; the other security headers (frame deny, nosniff, referrer policy, permissions policy, HSTS) are enforced.

## Tested end to end (devnet, 2026-12-08)

- Create → buy → resolve → claim cycle: `scripts/ciclo-completo.cjs`.
- Browser e2e, burner wallet: open a Venezuela market → "Adivinar SÍ" → confirm → devnet signature, 0 console errors.
- Browser e2e, connected wallet: a Wallet Standard test wallet connects, gets sponsored, signs the trade → devnet
  signature, 0 console errors.
- UI check `scripts/revisar-ui.cjs`: home + 3 country pages at 1366 px and 390 px, no overflow, tap targets ≥ 40 px.

## Honest limitations

- Devnet only, test money: not real funds and not financial advice.
- Resolution is manual by the market creator: there is no oracle.
- The sponsor cap and the rate limits live in memory, per server instance.
- The burner key sits in `localStorage`: fine for a devnet demo, never for mainnet.

## Devnet addresses

- Program ID: `GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y`
- Test USDC mint (Bola 8's own devnet test dollar, 6 dp; the pm-AMM faucet is offline, so the builder wallet mints and the sponsor route hands it out): `BBooKMzKgi7aKe78Tz7Jaw7aeWs44fscDuAsQNkfGtAp`
