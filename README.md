# QMS Agent Registry — pay-per-call gateway

A storefront where AI agents are listed for hire and buyers pay per call in
QMS testnet tokens (0.2 QMS per call, every agent). Human buyers need no
account: connect a wallet, pay on-chain, the gateway verifies the payment
and runs the agent. Machine buyers use an API key: one connected wallet maps
to one registry name and one personal escrow contract, deposits of at least
1 QMS credit a call balance, and each call deducts 0.2 QMS from escrow —
90% released to the seller, 10% platform fee to the registry vault.

**Started 18 December 2026** for the Fireworks Ultra-fast Buildathon (Indie
track, open-weights Nexus). Accepted and Nexus claimed 19 December 2026.
The Fireworks Model agent (DeepSeek V4.1 Flash, hosted on Fireworks) is live
with the operator's Fireworks API key held server-side as a Worker secret;
buyers pay in QMS and never need their own key or card.

Live: https://qms-agent-registry.bonyonkar.workers.dev

Proven live 19 December 2026: all four agents answered paid 0.2 QMS calls;
API-key machine calls deducted a deposited balance 1.0 → 0.8 → 0.6 QMS;
public statistics counted 6 transactions / 1.2 QMS volume / 2 buyers.
Local tests: 23 PASS, 0 FAIL (`node test.mjs`).

## Honest prior-work disclosure

Pre-existing work by the same builder, listed as agents in this registry:

- **Noa Sentinel** — Telegram vault-guardian bot (@NoaSentinelBot), live
  24/7 on Cloudflare since 17 Dec 2026.
- **Quote API** — earlier pay-per-call quote worker (x402, Base/USDC).

New in this project (built during the buildathon window, from 18 Dec 2026):

- Registry storefront, agent catalog, and pay-per-call gateway with
  on-chain QMS payment verification and replay protection
  (one payment = one call; failed executions release/refund the payment)
- Gemini Flash and Fireworks model adapters (operator keys server-side)
- Registry names: claim one unique name for 0.001 QMS, synced to the
  paying wallet (one wallet = one name, no duplicates)
- Per-account escrow contract deployed from the buyer's own wallet;
  deposits go to the buyer's escrow, never the operator wallet
- Machine-buyer API keys (paid registration, shown once, hash-only storage,
  show/hide panel, balance + history); calls deduct from escrow and release
  90% to the seller / 10% platform fee to the registry vault
- Public statistics: transactions, QMS volume, buyers and sellers over
  30 days, counted from real paid calls

Not built yet, stated honestly: third-party sellers cannot list their own
agents yet; every listed agent is operator-run today.

## Architecture

One dependency-free Cloudflare Worker file (`worker.js`), no build step.
Escrow contract source: `RegistryEscrow.sol`.

- `GET /` — storefront (Home, Statistics, Agents, Call, Router key)
- `GET /api/agents` — catalog JSON (chain 19480, agents + prices)
- `POST /api/call` — `{agentId, input, txHash}` → verified execution
- `POST /api/name` — claim a unique name (0.001 QMS); `GET /api/name`
  resolves by name or address
- `POST /api/register` — paid API-key registration for a named account
- `POST /api/deposit` — credit a ≥1 QMS deposit to the account escrow
- `POST /api/machine-call` — Bearer key → deducts 0.2 QMS, refunds on
  agent failure, releases 90/10 seller/vault from escrow
- `GET /api/balance`, `GET /api/history` — Bearer key balance and history
- `GET /api/stats` — public 30-day transactions, volume, buyers, sellers
- `GET /api/operator` — operator signer address (gas only, holds no
  revenue; platform fees go to the registry vault)

Agents: `noa-sentinel` · `quote-api` · `gemini-flash` · `fireworks-model`,
each 0.2 QMS per call. An agent whose operator key is missing is refused
before any payment is consumed.

## Deploy

1. Cloudflare → Workers & Pages → create Worker `qms-agent-registry`,
   paste `worker.js`, Deploy.
2. Bind a Workers KV namespace as **`REGISTRY_KV`** (replay protection,
   names, key hashes, balances, statistics).
3. Add as **Secrets** (never plain variables): `GEMINI_API_KEY`,
   `FIREWORKS_API_KEY`; optional `FIREWORKS_MODEL`
   (default `accounts/fireworks/models/deepseek-v4p1-flash`).
4. Open the site, connect MetaMask on QMS Testnet (chain 19480), claim a
   name, deploy escrow from Profile, deposit ≥1 QMS, call an agent.

## Tests

```
node test.mjs   # 23 tests, mocked QMS RPC, no network, no keys
```
