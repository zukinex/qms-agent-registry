// Agent Registry & Pay-Per-Call Gateway — QMS Testnet
// New project started 18 Dec 2026 for the Fireworks Ultra-fast Buildathon
// (Indie track). Nexus integration is added after buildathon approval;
// no Nexus use is claimed in this version.
//
// Storefront + JSON API in one dependency-free Cloudflare Worker file.
// Human buyers connect a wallet and pay per call. Machine buyers register
// once for a random API key, top up with an on-chain QMS deposit, and each
// call deducts the agent price from their balance (refunded on failure).
// Only the SHA-256 hash of a machine key is stored, never the key itself.
//
// Prior work (disclosed honestly): Noa Sentinel (Telegram bot, live since
// 17 Dec 2026) and Quote API pre-date this project. The registry, gateway,
// payment verification, and storefront in this file are new.

export const RPC = "https://rpc.testnet.qms.finance";
export const EXPLORER = "https://testnet.qmsscan.io";
export const CHAIN_ID = 19480;
export const PAY_TO = "0x45da5577FD66CB726689723e83DE02C3cD1D340c";
const ZERO = "0x0000000000000000000000000000000000000000";
const SENTINEL_ADDR = "0x0000000000000000000000000000000000000001";
const SELECTORS = { owners: "0xa0e67e2b", threshold: "0xe75235b8", nonce: "0xaffed0e0" };

export const AGENTS = [
  {
    id: "noa-sentinel",
    name: "Noa Sentinel",
    tagline: "Multisig vault security report",
    description:
      "Paste a vault or wallet address. Returns balance, signers, threshold, security score, quantum-readiness, and risk flags, read from public QMS chain data.",
    inputLabel: "Vault or wallet address (0x…)",
    priceQms: "0.01",
    provider: "Bonyonk (pre-existing agent, listed here)",
  },
  {
    id: "quote-api",
    name: "Quote API",
    tagline: "One quote per call",
    description: "Returns a short builder quote. The original pay-per-call agent, now listed in the registry.",
    inputLabel: "Topic (optional)",
    priceQms: "0.001",
    provider: "Bonyonk (pre-existing agent, listed here)",
  },
  {
    id: "gemini-flash",
    name: "Gemini Flash",
    tagline: "General AI answers",
    description: "Ask a question, get a Gemini Flash answer. Requires the operator's GEMINI_API_KEY secret; buyers never see the key.",
    inputLabel: "Your question",
    priceQms: "0.02",
    provider: "Google Gemini via operator key (adapter)",
  },
  {
    id: "fireworks-model",
    name: "Fireworks Model",
    tagline: "Fast open-model answers",
    description: "Ask a question, get an answer from a Fireworks-hosted open model. Adapter activates once Nexus access is configured.",
    inputLabel: "Your question",
    priceQms: "0.02",
    provider: "Fireworks via operator key (adapter, pending Nexus)",
  },
];

export function priceWei(agent) {
  const [whole, frac = ""] = agent.priceQms.split(".");
  return BigInt(whole) * 10n ** 18n + BigInt((frac + "0".repeat(18)).slice(0, 18) || "0");
}

export function isAddress(s) { return /^0x[0-9a-fA-F]{40}$/.test((s || "").trim()); }
export function isTxHash(s) { return /^0x[0-9a-fA-F]{64}$/.test((s || "").trim()); }
const short = (a) => `${a.slice(0, 6)}...${a.slice(-4)}`;

async function rpc(fetchFn, method, params) {
  const res = await fetchFn(RPC, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  const out = await res.json();
  if (out.error) throw new Error(out.error.message || JSON.stringify(out.error));
  return out.result;
}

// Verify a pay-per-call payment on QMS testnet.
// Returns { ok, reason?, from?, valueWei? }.
export async function verifyPayment({ agent, txHash, fetchFn = fetch, kv = null }) {
  if (!isTxHash(txHash)) return { ok: false, reason: "txHash must be a 0x-prefixed 32-byte hash" };
  const hash = txHash.toLowerCase();

  if (kv) {
    const used = await kv.get(`paid:${hash}`);
    if (used) return { ok: false, reason: "payment already used for a previous call" };
  }

  let tx, receipt;
  try {
    tx = await rpc(fetchFn, "eth_getTransactionByHash", [hash]);
    if (!tx) return { ok: false, reason: "transaction not found on QMS testnet" };
    receipt = await rpc(fetchFn, "eth_getTransactionReceipt", [hash]);
  } catch (e) {
    return { ok: false, reason: `RPC error: ${e.message}` };
  }
  if (!receipt) return { ok: false, reason: "transaction not confirmed yet, try again shortly" };
  if (receipt.status !== "0x1") return { ok: false, reason: "transaction failed on-chain" };
  if (!tx.to || tx.to.toLowerCase() !== PAY_TO.toLowerCase())
    return { ok: false, reason: `payment must be sent to ${PAY_TO}` };

  const valueWei = BigInt(tx.value);
  if (valueWei < priceWei(agent))
    return { ok: false, reason: `payment too small: need ${agent.priceQms} QMS` };

  if (kv) {
    // Mark used before executing so one payment can never buy two calls.
    await kv.put(`paid:${hash}`, JSON.stringify({ agent: agent.id, at: Date.now() }), {
      expirationTtl: 60 * 60 * 24 * 30,
    });
  }
  return { ok: true, from: tx.from, valueWei: valueWei.toString() };
}

// --- Agent executors -------------------------------------------------------

function decodeAddressArray(hex) {
  const raw = (hex || "0x").replace(/^0x/, "");
  if (raw.length < 128) return [];
  const len = parseInt(raw.slice(64, 128), 16);
  const out = [];
  for (let i = 0; i < len; i++) {
    const word = raw.slice(128 + i * 64, 128 + (i + 1) * 64);
    out.push("0x" + word.slice(24).toLowerCase());
  }
  return out;
}

export function securityScore(owners, threshold) {
  if (!owners.length) return { score: 20, grade: "single key" };
  let score = 100;
  if (owners.includes(ZERO) || owners.includes(SENTINEL_ADDR)) score -= 60;
  if (new Set(owners).size !== owners.length) score -= 25;
  if (threshold === 1 && owners.length > 1) score -= 45;
  if (threshold === owners.length && owners.length > 1) score -= 15;
  if (owners.length === 1) score -= 40;
  score = Math.max(0, Math.min(100, score));
  const grade = score >= 85 ? "strong" : score >= 65 ? "fair" : score >= 40 ? "weak" : "dangerous";
  return { score, grade };
}

export function quantumScore(owners, threshold) {
  if (!owners.length) return { score: 10, note: "single classical key, no redundancy" };
  let score = 40;
  if (owners.length >= 3) score += 25;
  else if (owners.length === 2) score += 15;
  if (threshold >= 2) score += 20;
  if (threshold < owners.length) score += 15;
  if (owners.includes(ZERO) || owners.includes(SENTINEL_ADDR)) score -= 30;
  score = Math.max(0, Math.min(100, score));
  const note =
    score >= 80 ? "well positioned for signer rotation if keys must migrate"
    : score >= 55 ? "partially ready; more signers would ease key migration"
    : "not ready; signer setup would block a key migration";
  return { score, note };
}

export function riskLines(owners, threshold) {
  const risks = [];
  if (owners.includes(ZERO)) risks.push("DANGER: a signer is the zero address. It has no private key and can never sign.");
  if (owners.includes(SENTINEL_ADDR)) risks.push("DANGER: a signer is the Safe sentinel address, an internal marker, not a human wallet.");
  if (new Set(owners).size !== owners.length) risks.push("WARNING: the same signer appears more than once.");
  if (threshold === 1 && owners.length > 1)
    risks.push(`WARNING: threshold is 1 of ${owners.length} — one key alone can move all funds.`);
  if (threshold === owners.length && owners.length > 1)
    risks.push(`NOTE: ${threshold} of ${owners.length} — every signer must sign; if one key is lost, funds are locked.`);
  return risks;
}

async function runSentinel(input, fetchFn) {
  const address = (input || "").trim();
  if (!isAddress(address)) throw new Error("input must be a vault or wallet address (0x…40 hex)");
  const call = (data) => rpc(fetchFn, "eth_call", [{ to: address, data }, "latest"]).catch(() => "0x");
  const [balanceHex, nonceHex, ownersHex, thresholdHex] = await Promise.all([
    rpc(fetchFn, "eth_getBalance", [address, "latest"]),
    rpc(fetchFn, "eth_getTransactionCount", [address, "latest"]),
    call(SELECTORS.owners),
    call(SELECTORS.threshold),
  ]);
  const owners = decodeAddressArray(ownersHex);
  const threshold = owners.length ? parseInt(thresholdHex, 16) || 0 : 0;
  const balanceQms = Number(BigInt(balanceHex)) / 1e18;
  const sec = securityScore(owners, threshold);
  const q = quantumScore(owners, threshold);
  const lines = [
    `Noa Sentinel report — ${short(address)}`,
    `Network: QMS Testnet (${CHAIN_ID})`,
    `Balance: ${balanceQms.toFixed(4)} QMS`,
    owners.length
      ? `Type: multisig vault, ${threshold} of ${owners.length} signers must sign`
      : "Type: regular wallet (not a multisig vault)",
    ...(owners.length ? ["Signers:", ...owners.map((o, i) => `  ${i + 1}. ${o}`)] : []),
    `Completed transactions (nonce): ${parseInt(nonceHex, 16)}`,
    `Security score: ${sec.score}/100 (${sec.grade})`,
    `Quantum-readiness: ${q.score}/100 — ${q.note}.`,
    ...(owners.length
      ? riskLines(owners, threshold).length
        ? ["Risk check:", ...riskLines(owners, threshold).map((r) => `- ${r}`)]
        : ["Risk check: no danger signs in this vault's public data."]
      : ["Risk check: one private key controls this wallet. If that key is lost or stolen, the funds are gone."]),
    `Verify on QMS Scan: ${EXPLORER}/address/${address}`,
  ];
  return lines.join("\n");
}

const QUOTES = [
  "Ship the smallest thing that proves the idea, then let real users argue with it.",
  "A vault is only as strong as its weakest signer.",
  "Build in public, verify on-chain, trust the receipts.",
  "The best agent is the one whose payment you can audit.",
  "First mover in a small ecosystem beats tenth mover in a big one.",
];

function runQuote(input) {
  const topic = (input || "").trim();
  const idx = topic
    ? [...topic].reduce((a, c) => a + c.charCodeAt(0), 0) % QUOTES.length
    : Math.floor(Math.random() * QUOTES.length);
  return topic ? `On "${topic}": ${QUOTES[idx]}` : QUOTES[idx];
}

async function runGemini(input, env, fetchFn) {
  if (!env?.GEMINI_API_KEY)
    throw new Error("Gemini Flash adapter is not configured yet (operator must set the GEMINI_API_KEY secret). Do not pay yet.");
  const res = await fetchFn(
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
    {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
      body: JSON.stringify({ contents: [{ parts: [{ text: String(input || "").slice(0, 4000) }] }] }),
    }
  );
  const out = await res.json();
  const text = out?.candidates?.[0]?.content?.parts?.map((p) => p.text).join("");
  if (!text) throw new Error("Gemini returned no answer: " + JSON.stringify(out).slice(0,300));
  return text;
}

async function runFireworks(input, env, fetchFn) {
  if (!env?.FIREWORKS_API_KEY)
    throw new Error("Fireworks adapter is not configured yet (Nexus access pending buildathon approval; operator must set the FIREWORKS_API_KEY secret). Do not pay yet.");
  const res = await fetchFn("https://api.fireworks.ai/inference/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${env.FIREWORKS_API_KEY}` },
    body: JSON.stringify({
      model: env.FIREWORKS_MODEL || "accounts/fireworks/models/llama-v3p1-8b-instruct",
      messages: [{ role: "user", content: String(input || "").slice(0, 4000) }],
      max_tokens: 512,
    }),
  });
  const out = await res.json();
  const text = out?.choices?.[0]?.message?.content;
  if (!text) throw new Error("Fireworks returned no answer");
  return text;
}

// An agent whose operator key is missing must be refused BEFORE any payment
// is verified or marked used, so a buyer never pays for a dead adapter.
export function agentAvailability(agent, env = {}) {
  if (agent.id === "gemini-flash" && !env?.GEMINI_API_KEY)
    return { available: false, reason: "Gemini Flash is not configured yet (operator must set the GEMINI_API_KEY secret). Do not pay yet." };
  if (agent.id === "fireworks-model" && !env?.FIREWORKS_API_KEY)
    return { available: false, reason: "Fireworks model is not configured yet (Nexus access pending; operator must set the FIREWORKS_API_KEY secret). Do not pay yet." };
  return { available: true, reason: null };
}

export async function executeAgent(agentId, input, env = {}, fetchFn = fetch) {
  switch (agentId) {
    case "noa-sentinel": return runSentinel(input, fetchFn);
    case "quote-api": return runQuote(input);
    case "gemini-flash": return runGemini(input, env, fetchFn);
    case "fireworks-model": return runFireworks(input, env, fetchFn);
    default: throw new Error(`unknown agent: ${agentId}`);
  }
}


// --- Machine-buyer API keys ------------------------------------------------
// Register -> random key (shown once) -> deposit QMS on-chain -> top up ->
// call with Authorization: Bearer <key>; price is deducted, refunded if the
// agent fails. KV keys: apikey:<sha256(key)> -> {balanceWei, createdAt, label}
//               paid:<txHash> reused for top-up replay protection.

export async function sha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export function newApiKey() {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return "qms_" + [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const fmtQms = (wei) => (Number(BigInt(wei)) / 1e18).toFixed(6).replace(/0+$/, "").replace(/\.$/, ".0");

export async function handleRegister(body, env = {}) {
  const kv = env.REGISTRY_KV;
  if (!kv) return { status: 503, body: { ok: false, error: "machine keys need REGISTRY_KV bound" } };
  const apiKey = newApiKey();
  const id = await sha256Hex(apiKey);
  await kv.put(`apikey:${id}`, JSON.stringify({ balanceWei: "0", label: String(body?.label || "").slice(0, 60), createdAt: Date.now() }));
  return { status: 201, body: { ok: true, apiKey, balanceQms: "0",
    note: "Save this key now: it is shown once, only its hash is stored. Top up via POST /api/topup {txHash} with this key, then POST /api/machine-call {agentId, input}." } };
}

async function loadAccount(apiKey, env) {
  if (!apiKey || !/^qms_[0-9a-f]{48}$/.test(apiKey)) return null;
  const id = await sha256Hex(apiKey);
  const raw = await env.REGISTRY_KV.get(`apikey:${id}`);
  return raw ? { id, ...JSON.parse(raw) } : null;
}
const saveAccount = (env, acct) => env.REGISTRY_KV.put(`apikey:${acct.id}`,
  JSON.stringify({ balanceWei: acct.balanceWei, label: acct.label, createdAt: acct.createdAt }));

export async function handleBalance(apiKey, env = {}) {
  if (!env.REGISTRY_KV) return { status: 503, body: { ok: false, error: "machine keys need REGISTRY_KV bound" } };
  const acct = await loadAccount(apiKey, env);
  if (!acct) return { status: 401, body: { ok: false, error: "unknown API key" } };
  return { status: 200, body: { ok: true, balanceQms: fmtQms(acct.balanceWei), label: acct.label || "", createdAt: acct.createdAt } };
}

export async function handleTopup(apiKey, body, env = {}, fetchFn = fetch) {
  if (!env.REGISTRY_KV) return { status: 503, body: { ok: false, error: "machine keys need REGISTRY_KV bound" } };
  const acct = await loadAccount(apiKey, env);
  if (!acct) return { status: 401, body: { ok: false, error: "unknown API key" } };
  // Any confirmed QMS payment to PAY_TO tops up its full value, once.
  const probe = { id: "topup", priceQms: "1" }; // minimum deposit 1 QMS (testnet)
  const payment = await verifyPayment({ agent: probe, txHash: body?.txHash, fetchFn, kv: env.REGISTRY_KV });
  if (!payment.ok) return { status: 402, body: { ok: false, error: payment.reason } };
  acct.balanceWei = (BigInt(acct.balanceWei) + BigInt(payment.valueWei)).toString();
  await saveAccount(env, acct);
  return { status: 200, body: { ok: true, toppedUpQms: fmtQms(payment.valueWei), balanceQms: fmtQms(acct.balanceWei),
    tx: `${EXPLORER}/tx/${String(body.txHash).toLowerCase()}` } };
}

export async function handleMachineCall(apiKey, body, env = {}, fetchFn = fetch) {
  if (!env.REGISTRY_KV) return { status: 503, body: { ok: false, error: "machine keys need REGISTRY_KV bound" } };
  const agent = AGENTS.find((a) => a.id === body?.agentId);
  if (!agent) return { status: 400, body: { ok: false, error: "unknown agentId" } };
  if (typeof body.input !== "string") return { status: 400, body: { ok: false, error: "input must be a string" } };
  const availability = agentAvailability(agent, env);
  if (!availability.available) return { status: 503, body: { ok: false, error: availability.reason, paymentTaken: false } };
  const acct = await loadAccount(apiKey, env);
  if (!acct) return { status: 401, body: { ok: false, error: "unknown API key" } };
  const price = priceWei(agent);
  if (BigInt(acct.balanceWei) < price)
    return { status: 402, body: { ok: false, error: `insufficient balance: need ${agent.priceQms} QMS, have ${fmtQms(acct.balanceWei)} QMS. Top up via POST /api/topup.` } };
  acct.balanceWei = (BigInt(acct.balanceWei) - price).toString();
  await saveAccount(env, acct);
  try {
    const result = await executeAgent(agent.id, body.input, env, fetchFn);
    await recordEvent(env, { agent: agent.id, priceWei: price.toString(), priceQms: agent.priceQms, buyer: `key:${acct.id}` });
    return { status: 200, body: { ok: true, agent: agent.id, priceQms: agent.priceQms, balanceQms: fmtQms(acct.balanceWei), result } };
  } catch (e) {
    acct.balanceWei = (BigInt(acct.balanceWei) + price).toString();
    await saveAccount(env, acct);
    return { status: 502, body: { ok: false, error: `${e.message} Price refunded to your balance.`, balanceQms: fmtQms(acct.balanceWei) } };
  }
}

// Public statistics + per-account history. One aggregate record (no KV list
// scans): totals, unique buyers/sellers, and 30 daily buckets for the bars.
async function recordEvent(env, ev) {
  const kv = env.REGISTRY_KV; if (!kv) return;
  try {
    const raw = await kv.get("stats:public");
    const s = raw ? JSON.parse(raw) : { tx: 0, volumeWei: "0", buyers: {}, sellers: {}, days: {} };
    s.tx += 1;
    s.volumeWei = (BigInt(s.volumeWei) + BigInt(ev.priceWei)).toString();
    if (ev.buyer) s.buyers[ev.buyer] = 1;
    if (ev.agent) s.sellers[ev.agent] = 1;
    const day = new Date().toISOString().slice(0, 10);
    s.days[day] = (s.days[day] || 0) + 1;
    const keys = Object.keys(s.days).sort();
    while (keys.length > 30) delete s.days[keys.shift()];
    await kv.put("stats:public", JSON.stringify(s));
    if (ev.buyer) {
      const hRaw = await kv.get(`hist:${ev.buyer}`);
      const hist = hRaw ? JSON.parse(hRaw) : [];
      hist.unshift({ at: Date.now(), agent: ev.agent, priceQms: ev.priceQms, tx: ev.tx || null });
      await kv.put(`hist:${ev.buyer}`, JSON.stringify(hist.slice(0, 50)));
    }
  } catch {}
}

export async function handleStats(env = {}) {
  const kv = env.REGISTRY_KV;
  if (!kv) return { status: 503, body: { ok: false, error: "stats need REGISTRY_KV bound" } };
  const raw = await kv.get("stats:public");
  const s = raw ? JSON.parse(raw) : { tx: 0, volumeWei: "0", buyers: {}, sellers: {}, days: {} };
  const days = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    days.push({ day: d, tx: s.days[d] || 0 });
  }
  return { status: 200, body: { ok: true, transactions: s.tx, volumeQms: fmtQms(s.volumeWei),
    buyers: Object.keys(s.buyers).length, sellers: Object.keys(s.sellers).length,
    agentsListed: AGENTS.length, days, asOf: new Date().toISOString() } };
}

export async function handleHistory(apiKey, env = {}) {
  if (!env.REGISTRY_KV) return { status: 503, body: { ok: false, error: "history needs REGISTRY_KV bound" } };
  const acct = await loadAccount(apiKey, env);
  if (!acct) return { status: 401, body: { ok: false, error: "unknown API key" } };
  const raw = await env.REGISTRY_KV.get(`hist:key:${acct.id}`);
  return { status: 200, body: { ok: true, balanceQms: fmtQms(acct.balanceWei), history: raw ? JSON.parse(raw) : [] } };
}

export async function handleWalletHistory(address, env = {}) {
  if (!env.REGISTRY_KV) return { status: 503, body: { ok: false, error: "history needs REGISTRY_KV bound" } };
  const addr = String(address || "").toLowerCase();
  if (!/^0x[0-9a-f]{40}$/.test(addr)) return { status: 400, body: { ok: false, error: "pass a wallet address" } };
  const raw = await env.REGISTRY_KV.get(`hist:${addr}`);
  return { status: 200, body: { ok: true, address: addr, history: raw ? JSON.parse(raw) : [] } };
}

// --- HTTP layer ------------------------------------------------------------

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj, null, 2), { status, headers: { "content-type": "application/json" } });

export async function handleCall(body, env = {}, fetchFn = fetch) {
  const agent = AGENTS.find((a) => a.id === body?.agentId);
  if (!agent) return { status: 400, body: { ok: false, error: "unknown agentId" } };
  if (typeof body.input !== "string") return { status: 400, body: { ok: false, error: "input must be a string" } };
  const availability = agentAvailability(agent, env);
  if (!availability.available)
    return { status: 503, body: { ok: false, error: availability.reason, paymentTaken: false } };
  const kv = env.REGISTRY_KV || null;
  const payment = await verifyPayment({ agent, txHash: body.txHash, fetchFn, kv });
  if (!payment.ok) return { status: 402, body: { ok: false, error: payment.reason } };
  try {
    const result = await executeAgent(agent.id, body.input, env, fetchFn);
    await recordEvent(env, { agent: agent.id, priceWei: payment.valueWei, priceQms: agent.priceQms, buyer: payment.from.toLowerCase(), tx: body.txHash });
    return {
      status: 200,
      body: {
        ok: true,
        agent: agent.id,
        paidBy: payment.from,
        priceQms: agent.priceQms,
        tx: `${EXPLORER}/tx/${body.txHash.toLowerCase()}`,
        replayProtection: kv ? "kv" : "none (bind REGISTRY_KV to enable)",
        result,
      },
    };
  } catch (e) {
    // The service did not run, so release the payment mark: the same tx can
    // be retried instead of the buyer paying twice for one result.
    let paymentReusable = false;
    if (kv && typeof kv.delete === "function") {
      try { await kv.delete(`paid:${String(body.txHash).toLowerCase()}`); paymentReusable = true; } catch {}
    }
    return {
      status: 502,
      body: {
        ok: false,
        error: paymentReusable ? `${e.message} Your payment was not consumed; retry with the same transaction.` : e.message,
        paidBy: payment.from,
        paymentReusable,
      },
    };
  }
}

export async function handleNameClaim(body, env = {}, fetchFn = fetch) {
  const name = String(body?.name || "").trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{2,23}$/.test(name))
    return { status: 400, body: { ok: false, error: "name must be 3-24 chars: lowercase letters, numbers, dashes" } };
  const kv = env.REGISTRY_KV;
  if (!kv) return { status: 503, body: { ok: false, error: "names need REGISTRY_KV bound" } };
  const existing = await kv.get(`name:${name}`);
  if (existing) return { status: 409, body: { ok: false, error: "name already claimed", name } };
  const probe = { id: "name-claim", priceQms: 0.001 };
  const payment = await verifyPayment({ agent: probe, txHash: body?.txHash, fetchFn, kv });
  if (!payment.ok) return { status: 402, body: { ok: false, error: payment.reason } };
  const address = payment.from.toLowerCase();
  const mine = await kv.get(`addrname:${address}`);
  if (mine) {
    if (typeof kv.delete === "function") { try { await kv.delete(`paid:${String(body.txHash).toLowerCase()}`); } catch {} }
    return { status: 409, body: { ok: false, error: "this wallet already has a name", name: mine, address } };
  }
  await kv.put(`name:${name}`, JSON.stringify({ name, address, claimedAt: Date.now() }));
  await kv.put(`addrname:${address}`, name);
  return { status: 201, body: { ok: true, name, address, note: "Name is synced to the wallet that paid the claim. Future name-service collaboration can resolve this record." } };
}

export async function handleNameLookup(query, env = {}) {
  const kv = env.REGISTRY_KV;
  if (!kv) return { status: 503, body: { ok: false, error: "names need REGISTRY_KV bound" } };
  const name = String(query.get("name") || "").trim().toLowerCase();
  const address = String(query.get("address") || "").trim().toLowerCase();
  if (name) {
    const raw = await kv.get(`name:${name}`);
    return raw ? { status: 200, body: { ok: true, ...JSON.parse(raw) } }
               : { status: 404, body: { ok: false, error: "name not claimed", name } };
  }
  if (/^0x[0-9a-f]{40}$/.test(address)) {
    const found = await kv.get(`addrname:${address}`);
    return found ? { status: 200, body: { ok: true, name: found, address } }
                 : { status: 404, body: { ok: false, error: "no name for address", address } };
  }
  return { status: 400, body: { ok: false, error: "pass ?name= or ?address=" } };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/agents") {
      const agents = AGENTS.map((a) => {
        const { available, reason } = agentAvailability(a, env);
        return { ...a, available, unavailableReason: reason };
      });
      return json({ ok: true, chain: CHAIN_ID, payTo: PAY_TO, agents });
    }
    const bearer = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    if (url.pathname === "/api/register" && request.method === "POST") {
      let body = {}; try { body = await request.json(); } catch {}
      const { status, body: out } = await handleRegister(body, env);
      return json(out, status);
    }
    if ((url.pathname === "/api/topup" || url.pathname === "/api/machine-call") && request.method === "POST") {
      let body; try { body = await request.json(); } catch { return json({ ok: false, error: "invalid JSON" }, 400); }
      const { status, body: out } = url.pathname === "/api/topup"
        ? await handleTopup(bearer, body, env) : await handleMachineCall(bearer, body, env);
      return json(out, status);
    }
    if (url.pathname === "/api/stats" && request.method === "GET") {
      const { status, body: out } = await handleStats(env);
      return json(out, status);
    }
    if (url.pathname === "/api/history" && request.method === "GET") {
      const addr = url.searchParams.get("address");
      const { status, body: out } = addr ? await handleWalletHistory(addr, env) : await handleHistory(bearer, env);
      return json(out, status);
    }
    if (url.pathname === "/api/balance" && request.method === "GET") {
      const { status, body: out } = await handleBalance(bearer, env);
      return json(out, status);
    }
    if (url.pathname === "/api/name" && request.method === "POST") {
      let body; try { body = await request.json(); } catch { return json({ ok: false, error: "invalid JSON" }, 400); }
      const { status, body: out } = await handleNameClaim(body, env);
      return json(out, status);
    }
    if (url.pathname === "/api/name" && request.method === "GET") {
      const { status, body: out } = await handleNameLookup(url.searchParams, env);
      return json(out, status);
    }
    if (url.pathname === "/api/call" && request.method === "POST") {
      let body;
      try { body = await request.json(); } catch { return json({ ok: false, error: "invalid JSON" }, 400); }
      const { status, body: out } = await handleCall(body, env);
      return json(out, status);
    }
    if (url.pathname === "/" || url.pathname === "/index.html") {
      return new Response(STOREFRONT_HTML, { headers: { "content-type": "text/html; charset=utf-8" } });
    }
    return json({ ok: false, error: "not found" }, 404);
  },
};

const STOREFRONT_HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="data:image/webp;base64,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"><title>QMS Agent Registry — pay per call</title>
<style>
  [hidden]{display:none!important}
  body{font-family:system-ui,sans-serif;margin:0;background:#0b1220;color:#e6edf7}
  header{padding:20px;max-width:960px;margin:auto;width:100%;box-sizing:border-box;display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:nowrap}
  header>div{flex:1;min-width:0}
  #connect{flex:0 0 auto;margin-top:6px}
  h1{font-size:22px;margin:0}.sub{color:#93a4bd;font-size:14px}
  main{max-width:960px;margin:auto;padding:0 20px 40px}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px}
  .card{background:#121c30;border:1px solid #22314f;border-radius:14px;padding:16px;cursor:pointer}
  .card.sel{border-color:#2dd4bf}.card h3{margin:0 0 4px}.tag{color:#2dd4bf;font-size:13px}
  .desc{color:#b7c4d9;font-size:14px;min-height:60px}.price{font-weight:700}
  .prov{color:#7d8ea9;font-size:12px;margin-top:6px}
  button{background:#2dd4bf;color:#04211c;border:0;border-radius:10px;padding:10px 16px;font-weight:700;cursor:pointer}
  button:disabled{opacity:.5;cursor:default}
  .panel{background:#121c30;border:1px solid #22314f;border-radius:14px;padding:16px;margin-top:18px}
  textarea{width:100%;box-sizing:border-box;background:#0b1220;color:#e6edf7;border:1px solid #22314f;border-radius:10px;padding:10px;min-height:70px}
  pre{white-space:pre-wrap;background:#0b1220;border:1px solid #22314f;border-radius:10px;padding:12px}
  a{color:#2dd4bf}.hist{font-size:13px;color:#b7c4d9}
  .layout{display:flex;max-width:1180px;margin:auto;align-items:flex-start}
  nav.side{position:sticky;top:0;width:210px;flex:0 0 210px;padding:20px 14px;display:flex;flex-direction:column;gap:4px}
  nav.side a{color:#b7c4d9;text-decoration:none;padding:9px 12px;border-radius:10px;font-size:15px}
  nav.side a:hover,nav.side a.on{background:#16233c;color:#e6edf7}
  nav.side .grp{color:#7d8ea9;font-size:12px;letter-spacing:.08em;margin:16px 12px 4px}
  .content{flex:1;min-width:0}
  @media(max-width:760px){.layout{flex-direction:column}nav.side{position:static;width:auto;flex:none;flex-direction:row;flex-wrap:wrap}nav.side .grp{width:100%}}
</style></head><body><div class="layout">
<nav class="side">
  <a href="javascript:void(0)" data-nav="home" class="on">⌂ Home</a>
  <a href="javascript:void(0)" data-nav="statistics">📊 Statistics</a>
  <a href="javascript:void(0)" data-nav="agents">▦ Agents</a>
  <div class="grp">NETWORK</div>
  <a href="javascript:void(0)" data-nav="call">{ } Call</a>
  <a href="javascript:void(0)" data-nav="router">⑂ Router key</a>
</nav>
<div class="content">
<header>
  <div><h1><img src="data:image/webp;base64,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" alt="Noa Sentinel owl shield" style="width:56px;height:56px;border-radius:14px;vertical-align:middle;margin-right:12px">QMS Agent Registry</h1><div class="sub">AI agents for hire — pay per call in QMS testnet (chain 19480). Humans pay per call from their wallet. Machines register once for an API key and top up on-chain.</div></div>
  <div style="text-align:right"><button id="connect">Connect wallet</button><div id="walletStatus" class="sub"></div></div>
</header>
<main>
      <div class="panel" data-page="home"><h3>Home</h3>
    <p class="sub">AI agents for hire on QMS testnet. Humans connect a wallet and pay per call. Machines create a router key, top up once, and calls deduct automatically.</p>
    <p class="sub">Use Statistics for public activity, Agents to browse who is listed, Call to pay and run an agent, and Router key for machine buyers.</p>
  </div>
  <div class="panel" id="profilePanel" data-page="profile" hidden><h3>Profile</h3>
    <p class="sub" id="profileInfo">Connect your wallet first.</p>
    <p><button id="disconnectBtn" type="button">Disconnect wallet</button></p>
  </div>
<div class="panel" id="statsPanel" data-page="statistics"><h3>Statistics</h3>
    <p class="sub">What moves through the QMS Agent Registry, read from paid calls. Past 30 days.</p>
    <div class="grid" id="statsCards"></div>
    <p class="sub" id="statsFoot"></p>
  </div>
  <div class="grid" id="agents" data-page="agents"></div>
  <div class="panel" id="callPanel" data-page="call">
    <h3 id="callTitle">Pick an agent</h3>
    <textarea id="input" placeholder="Input for the agent"></textarea>
    <p><button id="call" disabled>Pay &amp; call</button> <span id="status" class="sub"></span></p>
    <pre id="result" hidden></pre>
  </div>
  <div class="panel" id="historyPanel" data-page="profile"><h3>History (this browser)</h3><div class="hist" id="history">No calls yet.</div></div>
  <section id="keyPanel" data-page="router" style="margin-top:28px;border:1px solid #2a3f3a;border-radius:14px;padding:18px">
    <h2>Machine buyers: create your API key</h2>
    <p class="sub">For agents and apps that cannot click a wallet. Register once, save the key, top up QMS on-chain, then every call deducts automatically. Failed calls refund.</p>
    <button id="createKey">Create API key</button>
    <pre id="keyOut" hidden></pre>
    <p class="sub">Top up (minimum 1 QMS): send QMS to the registry wallet, then POST /api/topup with your key and tx hash. Call: POST /api/machine-call with your key in the Authorization header.</p>
  </section>
      <div class="panel" id="myKeyPanel" data-page="router"><h3>My API key</h3>
    <p class="sub">Your key is saved in this browser only. Use the eye button to show or hide it, and check its balance any time.</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <input id="myKey" type="password" placeholder="qms_…" autocomplete="off" style="flex:1;min-width:220px;box-sizing:border-box;background:#0b1220;color:#e6edf7;border:1px solid #22314f;border-radius:10px;padding:10px">
      <button id="toggleKey" type="button">👁 Show</button>
      <button id="checkBalance" type="button">Check balance</button>
    </div>
    <p id="balanceOut" class="sub"></p><div class="hist" id="accountHistory"></div>
  </div>
  <div class="panel" id="namePanel" data-page="profile"><h3>Claim your registry name</h3>
    <p class="sub">Connect your wallet, pick a name, pay 0.001 QMS once.</p>
    <input id="nameInput" placeholder="your-name" style="width:100%;box-sizing:border-box;background:#0b1220;color:#e6edf7;border:1px solid #22314f;border-radius:10px;padding:10px">
    <p><button id="claimName">Claim name</button> <span id="nameStatus" class="sub"></span></p>
    <pre id="nameOut" hidden></pre>
  </div>
  <div class="panel" id="guardianPanel" data-page="hidden"><h3>Guardian</h3>
    <p class="sub">Dispute review for buyer complaints. Today every listed agent is operator-run, so there are no third-party seller cases to review yet. When outside sellers list agents here, Guardian is where a complaint gets checked against the on-chain payment record. Noa Sentinel already guards team vaults in the meantime.</p>
  </div>
  <div class="panel" id="helpPanel" data-page="home"><h3>Help</h3><p class="sub">Humans: connect a wallet on QMS testnet (chain 19480), pick an agent, pay per call. Machines: create a router key above, top up QMS on-chain, call POST /api/machine-call with Authorization: Bearer YOUR_KEY. Failed calls refund automatically. Sentinel only reads public chain data and never holds keys.</p></div>
</main></div></div>
<script>
const PAY_TO = "${PAY_TO}";
let agents = [], selected = null, account = null;
const $ = (id) => document.getElementById(id);
const history = JSON.parse(localStorage.getItem("registry-history") || "[]");

function renderHistory() {
  $("history").innerHTML = history.length
    ? history.map(h => "<div>" + h.at + " — " + h.agent + " — " + h.price + " QMS — <a target=_blank href=https://testnet.qmsscan.io/tx/" + h.tx + ">" + h.tx.slice(0,10) + "…</a></div>").join("")
    : "No calls yet.";
}
async function load() {
  const r = await fetch("/api/agents"); const d = await r.json(); agents = d.agents;
  $("agents").innerHTML = agents.map(a =>
    '<div class="card" data-id="' + a.id + '"><h3>' + a.name + '</h3><div class="tag">' + a.tagline +
    '</div><p class="desc">' + a.description + '</p><div class="price">' + a.priceQms + ' QMS / call</div>' +
    '<div class="prov">' + a.provider + '</div>' +
    (a.available === false ? '<div class="prov">⏳ Not configured yet — do not pay</div>' : '') + '</div>').join("");
  document.querySelectorAll(".card").forEach(c => c.onclick = () => select(c.dataset.id));
  select(agents[0].id); renderHistory();
}
function select(id) {
  selected = agents.find(a => a.id === id);
  document.querySelectorAll(".card").forEach(c => c.classList.toggle("sel", c.dataset.id === id));
  $("callTitle").textContent = "Call " + selected.name + " — " + selected.priceQms + " QMS";
  $("input").placeholder = selected.inputLabel;
  $("call").disabled = !account || selected.available === false;
  $("status").textContent = selected.available === false ? (selected.unavailableReason || "Not configured yet.") : "";
}
$("connect").onclick = async () => {
  if (account) { showPage("profile"); loadProfile(); return; }
  if (!window.ethereum) { $("walletStatus").textContent = "No wallet found. Open this page in a browser with MetaMask."; return; }
  $("walletStatus").textContent = "Opening MetaMask… approve the connection there.";
  let accounts;
  try { accounts = await window.ethereum.request({ method: "eth_requestAccounts" }); }
  catch (e) {
    $("walletStatus").textContent = e && e.code === -32002
      ? "MetaMask already has a pending request. Click the MetaMask icon in your browser toolbar and approve it."
      : "Wallet connection failed: " + (e && e.message ? e.message : e);
    return;
  }
  if (!accounts || !accounts[0]) { $("walletStatus").textContent = "No account returned by MetaMask. Unlock MetaMask and try again."; return; }
  account = accounts[0];
  try {
    await window.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: "0x4c18" }] });
  } catch (e) {
    if (e && e.code === 4902) {
      try {
        await window.ethereum.request({ method: "wallet_addEthereumChain", params: [{
          chainId: "0x4c18", chainName: "QMS Testnet",
          rpcUrls: ["https://rpc.testnet.qms.finance"], nativeCurrency: { name: "QMS", symbol: "QMS", decimals: 18 },
          blockExplorerUrls: ["https://testnet.qmsscan.io"] }] });
      } catch (e2) { $("walletStatus").textContent = "Connected, but adding QMS Testnet failed: " + (e2 && e2.message ? e2.message : e2); }
    } else {
      $("walletStatus").textContent = "Connected, but switching to QMS Testnet failed: " + (e && e.message ? e.message : e) + " Switch manually in MetaMask before paying.";
    }
  }
  $("connect").textContent = account.slice(0,6) + "…" + account.slice(-4); showPage("profile"); loadProfile();
  if (selected) $("call").disabled = selected.available === false;
};
function toWeiHex(qms) {
  const [w, f = ""] = qms.split(".");
  const wei = BigInt(w) * 10n**18n + BigInt((f + "0".repeat(18)).slice(0,18) || "0");
  return "0x" + wei.toString(16);
}
$("call").onclick = async () => {
  $("call").disabled = true; $("result").hidden = true;
  try {
    $("status").textContent = "Confirm the " + selected.priceQms + " QMS payment in your wallet…";
    const txHash = await window.ethereum.request({ method: "eth_sendTransaction",
      params: [{ from: account, to: PAY_TO, value: toWeiHex(selected.priceQms) }] });
    $("status").textContent = "Payment sent, waiting for confirmation and agent result…";
    for (let i = 0; i < 30; i++) {
      const r = await fetch("/api/call", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ agentId: selected.id, input: $("input").value, txHash }) });
      const d = await r.json();
      if (r.status === 402 && /not confirmed/.test(d.error || "")) { await new Promise(s => setTimeout(s, 2000)); continue; }
      if (!d.ok) throw new Error(d.error || "call failed");
      $("result").textContent = d.result; $("result").hidden = false;
      $("status").innerHTML = 'Paid by ' + d.paidBy.slice(0,6) + '… — <a target="_blank" href="' + d.tx + '">view payment on QMS Scan</a>';
      history.unshift({ at: new Date().toLocaleString(), agent: selected.name, price: selected.priceQms, tx: txHash });
      localStorage.setItem("registry-history", JSON.stringify(history.slice(0, 20)));
      renderHistory();
      break;
    }
  } catch (e) { $("status").textContent = "Error: " + e.message; }
  $("call").disabled = !account || (selected && selected.available === false);
};
load();
  $("createKey").onclick = async () => {
    const r = await fetch("/api/register", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
    const d = await r.json();
    const out = $("keyOut"); out.hidden = false;
    if (d.apiKey) { localStorage.setItem("registry-api-key", d.apiKey); $("myKey").value = d.apiKey; }
    out.textContent = d.apiKey ? ("Save this key now, it is shown once:\\n" + d.apiKey + "\\nBalance: " + (d.balanceQms ?? 0) + " QMS") : JSON.stringify(d, null, 2);
  };
  $("claimName").onclick = async () => {
    const name = $("nameInput").value.trim().toLowerCase();
    if (!account) { $("nameStatus").textContent = "Connect your wallet first."; return; }
    if (!name) { $("nameStatus").textContent = "Type a name first."; return; }
    try {
      $("nameStatus").textContent = "Confirm the 0.001 QMS claim payment in your wallet…";
      const txHash = await window.ethereum.request({ method: "eth_sendTransaction",
        params: [{ from: account, to: PAY_TO, value: toWeiHex("0.001") }] });
      for (let i = 0; i < 30; i++) {
        const r = await fetch("/api/name", { method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ name, txHash }) });
        const d = await r.json();
        if (r.status === 402 && /not confirmed/.test(d.error || "")) { await new Promise(s => setTimeout(s, 2000)); continue; }
        if (!d.ok) throw new Error(d.error || "claim failed");
        $("nameOut").hidden = false;
        $("nameOut").textContent = "Name claimed: " + d.name + "\\nWallet: " + d.address;
        $("nameStatus").textContent = "Done. Your name is synced to your wallet.";
        break;
      }
    } catch (e) { $("nameStatus").textContent = "Error: " + e.message; }
  };
  const savedKey = localStorage.getItem("registry-api-key");
  if (savedKey) $("myKey").value = savedKey;
  $("myKey").addEventListener("change", () => localStorage.setItem("registry-api-key", $("myKey").value.trim()));
  $("toggleKey").onclick = () => {
    const inp = $("myKey");
    const show = inp.type === "password";
    inp.type = show ? "text" : "password";
    $("toggleKey").textContent = show ? "🙈 Hide" : "👁 Show";
  };
  $("checkBalance").onclick = async () => {
    const key = $("myKey").value.trim();
    if (!key) { $("balanceOut").textContent = "Create or paste your API key first."; return; }
    localStorage.setItem("registry-api-key", key);
    const r = await fetch("/api/balance", { headers: { authorization: "Bearer " + key } });
    const d = await r.json();
    $("balanceOut").textContent = d.ok ? ("Balance: " + d.balanceQms + " QMS") : ("Error: " + (d.error || "unknown key"));
    if (d.ok) loadAccountHistory(key);
  };
  async function loadStats() {
    try {
      const d = await (await fetch("/api/stats")).json();
      if (!d.ok) return;
      const max = Math.max(1, ...d.days.map(x => x.tx));
      const bars = d.days.map(x => '<span title="' + x.day + ': ' + x.tx + '" style="display:inline-block;width:6px;margin-right:2px;background:#f59e0b;border-radius:2px;height:' + Math.max(3, Math.round(36 * x.tx / max)) + 'px;vertical-align:bottom"></span>').join("");
      const card = (label, value) => '<div class="card"><div class="sub">' + label + '</div><div style="font-size:28px;font-weight:800">' + value + '</div><div style="margin-top:8px">' + bars + '</div></div>';
      $("statsCards").innerHTML = card("Transactions", d.transactions) + card("Volume", d.volumeQms + " QMS") + card("Buyers", d.buyers) + card("Sellers", d.sellers);
      $("statsFoot").textContent = d.agentsListed + " agents listed, as of " + d.asOf.slice(11,16) + " UTC";
    } catch {}
  }
  loadStats();
  async function loadAccountHistory(key) {
    const r = await fetch("/api/history", { headers: { authorization: "Bearer " + key } });
    const d = await r.json();
    if (!d.ok) { $("accountHistory").textContent = ""; return; }
    $("accountHistory").innerHTML = d.history.length
      ? d.history.map(h => "<div>" + new Date(h.at).toLocaleString() + " — " + h.agent + " — " + h.priceQms + " QMS</div>").join("")
      : "No calls on this key yet.";
  }

function showPage(page) {
  document.querySelectorAll("[data-page]").forEach(el => {
    el.hidden = el.dataset.page !== page;
  });
  document.querySelectorAll("[data-nav]").forEach(a =>
    a.classList.toggle("on", a.dataset.nav === page));
  if (page === "profile" && !account) showPage("home");
}
document.querySelectorAll("[data-nav]").forEach(a =>
  a.onclick = (e) => { e.preventDefault(); showPage(a.dataset.nav); });
async function loadProfile() {
  if (!account) return;
  let nameText = "No registry name yet. Claim one below.";
  try {
    const d = await (await fetch("/api/name?address=" + account)).json();
    if (d.ok) nameText = "Registry name: " + d.name;
  } catch {}
  $("profileInfo").textContent = nameText + " · Wallet: " + account;
  $("namePanel").hidden = false;
  try {
    const d = await (await fetch("/api/history?address=" + account)).json();
    if (d.ok) $("history").innerHTML = d.history.length
      ? d.history.map(h => "<div>" + new Date(h.at).toLocaleString() + " — " + h.agent + " — " + h.priceQms + " QMS</div>").join("")
      : "No calls from this wallet yet.";
  } catch {}
}
$("disconnectBtn").onclick = async () => {
  try { await window.ethereum.request({ method: "wallet_revokePermissions", params: [{ eth_accounts: {} }] }); } catch (e) {}
  account = null; $("connect").textContent = "Connect wallet"; $("call").disabled = true;
  showPage("home");
};
showPage("home");
</script></body></html>`;
