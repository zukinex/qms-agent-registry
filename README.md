# QMS Agent Registry — pay-per-call gateway

A storefront where AI agents are listed for hire and buyers pay per call in
QMS testnet tokens. Human buyers need no account: connect a wallet, pay
on-chain, the gateway verifies the payment and runs the agent. Machine
buyers register once for a random API key, top up with an on-chain QMS
deposit, and each call deducts the price from their balance.

**Started 18 December 2026** for the Fireworks Ultra-fast Buildathon (Indie
track, open-weights Nexus). Accepted 19 December 2026. Claiming the Nexus
Pass currently stops at a card check and the builder has no card, so support
was emailed on 19 December asking for card-free activation. Until that opens,
this version makes no Nexus-use claim and the Fireworks model agent stays
listed as not configured yet.

Live: https://qms-agent-registry.bonyonkar.workers.dev

## Honest prior-work disclosure

Pre-existing work by the same builder, listed as agents in this registry:

- **Noa Sentinel** — Telegram vault-guardian bot (@NoaSentinelBot), live
  24/7 on Cloudflare since 17 Dec 2026. Its scoring logic (security score,
  quantum-readiness, risk flags) is reused conceptually here.
- **Quote API** — earlier pay-per-call quote worker (x402, Base/USDC).

New in this project (built during the buildathon window):

- The registry storefront UI and agent catalog
- The pay-per-call gateway with on-chain QMS payment verification
- Replay protection (one payment = one call)
- Gemini Flash and Fireworks model adapters (operator-key, server-side)
- Machine-buyer API keys (19 Dec 2026): register, on-chain top-up
  (minimum 1 QMS on testnet), per-call deduction, automatic refund on
  agent failure; only the SHA-256 hash of each key is stored. A My API key
  panel shows/hides the key, checks its balance, and lists its call history
- Registry names (19 Dec 2026): connect a wallet, claim one unique name for
  0.001 QMS; the name is synced to the paying wallet (one name per wallet,
  no duplicates), ready for a future name-service collaboration
- Public statistics (19 Dec 2026): transactions, QMS volume, buyers and
  sellers over 30 days, counted from real paid calls; per-account history
  stays private to that account's key
- Sidebar storefront (Home, Statistics, Agents, History, Call, Router key,
  Guardian, My API key, My name, Help) with the owl-shield logo. Guardian is
  the dispute-review seat: no third-party seller cases exist yet, so it
  explains that honestly instead of faking a queue

## Architecture

One dependency-free Cloudflare Worker file (`worker.js`), no build step.

```
Buyer browser ──connect wallet (window.ethereum, chain 19480)
     │  1. eth_sendTransaction: price QMS ──► payTo 0x45da…340c
     │  2. POST /api/call {agentId, input, txHash}
     ▼
Worker gateway
     │  3. availability check: an agent whose operator key is missing is
     │     refused (503) before any payment is verified or consumed, and
     │     its card shows "not configured yet" with Pay disabled
     │  4. eth_getTransactionByHash + Receipt via QMS RPC
     │     checks: confirmed, status ok, to == payTo, value >= price
     │  5. KV replay check: paid:<txHash> must not exist, then mark used
     │  6. execute agent, return result + QMS Scan payment link;
     │     if execution fails, the payment mark is released so the same
     │     transaction can be retried instead of paying twice
     ▼
Agents: noa-sentinel (chain reads) · quote-api · gemini-flash · fireworks-model
```

- `GET /` — storefront (sidebar, statistics, agent cards, connect wallet,
  call panel, history, router key, My API key, name claim, Guardian, help)
- `GET /api/agents` — catalog JSON (chain, payTo, agents + prices)
- `POST /api/call` — `{agentId, input, txHash}` → verified execution.
- `POST /api/register` — `{label}` → random `qms_…` API key, shown once.
- `POST /api/topup` — Bearer key + `{txHash}` → credits the deposit value.
- `POST /api/machine-call` — Bearer key + `{agentId, input}` → deducts the
  price, refunds it if the agent fails.
- `GET /api/balance` — Bearer key → key balance.
- `GET /api/history` — Bearer key → that key's call history.
- `GET /api/stats` — public 30-day transactions, volume, buyers, sellers.
- `POST /api/name` — `{name, txHash}` → claim a unique name for the paying
  wallet (0.001 QMS). `GET /api/name?name=` or `?address=` resolves it.
  Returns 402 with a reason when payment verification fails
  ("not confirmed yet" is retryable; the UI polls it).

Prices: Sentinel 0.01 QMS · Quote 0.001 QMS · Gemini Flash 0.02 QMS ·
Fireworks Model 0.02 QMS. Payments go directly to the operator wallet
`0x45da5577FD66CB726689723e83DE02C3cD1D340c`; the gateway never custodies
funds and never sees buyer keys. Operator API keys (Gemini/Fireworks) live
only as Worker secrets; buyers never receive them.

## Deploy (Cloudflare, manual — live since 18 Dec 2026 at qms-agent-registry.bonyonkar.workers.dev; Quote 0.001 QMS and Sentinel 0.01 QMS paid calls proven on-chain that morning)

1. Cloudflare dashboard → Workers & Pages → Create Worker
   (suggested name: `qms-agent-registry`).
2. Edit code → paste the full contents of `worker.js` → Deploy.
3. Storage & databases → Workers KV → create namespace
   `agent-registry-kv`, then bind it to the worker as **`REGISTRY_KV`**
   (Settings → Bindings). Without the binding the gateway still works but
   replay protection is off — bind it before any public demo.
4. Settings → Variables and Secrets → add as **Secrets** (never plain
   variables, never in chat):
   - `GEMINI_API_KEY` — enables the Gemini Flash agent
   - `FIREWORKS_API_KEY` — enables the Fireworks agent (after Nexus access)
   - optional `FIREWORKS_MODEL` — defaults to
     `accounts/fireworks/models/llama-v3p1-8b-instruct`
5. Open the worker URL, connect MetaMask on QMS Testnet (the page offers
   to add the chain), fund from the QMS faucet, run a 0.001 QMS Quote call
   as a smoke test, then a Sentinel call on a real vault address.

## Tests

```
node test.mjs   # 23 tests, mocked QMS RPC, no network, no keys
```

Covers payment verification (valid, wrong recipient, underpaid, failed,
unconfirmed, unknown, malformed hash), KV replay protection, Sentinel
wallet + vault reports, Quote, not-configured adapter errors, machine-key
register/topup/deduct/refund, and unknown-key rejection.

## Demo script (≈60 seconds, human voiceover)

1. "This is the QMS Agent Registry. Agents for hire, paid per call
   on-chain. Humans need only a wallet; machines get a router key."
2. Connect wallet → show QMS Testnet balance.
3. Pick **Noa Sentinel**, paste a vault address, click Pay & call,
   confirm 0.01 QMS in MetaMask.
4. Report appears: signers, threshold, security score,
   quantum-readiness. Click the QMS Scan link to show the payment tx.
5. "One payment buys exactly one call — replaying the same transaction
   hash is rejected. The same gateway lists a quote agent and AI model
   adapters; operator keys stay server-side."
6. Show the statistics panel, My API key (show/hide, balance, history),
   the name claim, and the machine-buyer flow briefly: register → top up
   at least 1 QMS → call with Bearer key, balance deducts per call.

## Remaining for Nexus integration

1. Nexus Pass claim is blocked at the card check (builder has no card);
   support emailed 19 December 2026 for card-free activation. If it opens,
   connect the coding tool to Nexus with the open-weights option, do the
   remaining polish through Nexus so usage is verifiable, and keep the
   Analytics usage screenshots for the submission.
2. Set `FIREWORKS_API_KEY` secret, verify the Fireworks agent end-to-end
   with a paid call, pick the demo model.
3. Demo video with human narration (Indonesian OK, AI voiceover =
   ineligible), submit before Mon 21 Dec 2026 11:59 WIB.
