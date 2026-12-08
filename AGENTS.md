<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Bola 8 — agent rules

**Bola 8** is a guessing market ("adivinanzas") scoped to **Venezuela (`VE`)**, **Colombia (`CO`)** and **Argentina (`AR`)**,
built on **Solana devnet** with the **pm-AMM** program (`@pm-amm/sdk`). Real stack: Next.js 16 App Router, React 19,
TypeScript strict, Tailwind 4 (`@theme` in `app/globals.css`), `@solana/web3.js`, a burner wallet in localStorage,
d3-geo + topojson for the map. There is no Polymarket CLOB, EIP-712, wagmi or Zustand here: do not add them.

Load the skill for the area you touch (`.claude/skills/`):
- copy, metadata, country scope → `bola8-brand-copy`
- styling, tokens, anti-AI-slop → `anti-ai-slop-ui`
- the South America map → `latam-map-engine`

Invariants:
1. Server-only secrets (`SOLANA_RPC_URL`, `BUILDER_WALLET_JSON`) never get a `NEXT_PUBLIC_` prefix and are never logged.
2. Signing goes through the pm-AMM client from `useDemoWallet()` (burner or connected wallet); server secrets stay in `lib/server/`.
3. `webpack` must keep `serverExternalPackages` for `ws`, `rpc-websockets`, `@solana/web3.js`, `@anchor-lang/core`
   (bundling `ws` crashes the build); do NOT externalize `@pm-amm/sdk`.
4. One improvement per turn; audit first (list files and violations), then edit.

Before finishing: `npx tsc --noEmit`, `npx eslint app components lib data scripts next.config.ts`, `npm run build`
(read bare exit codes), then `node scripts/revisar-ui.cjs <base> <outdir> <playwright-core> <chromium>` and LOOK at
the screenshots. A repeated mistake becomes one new line in the matching skill.
