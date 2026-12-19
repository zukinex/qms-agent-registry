// Agent Registry & Pay-Per-Call Gateway — QMS Testnet
// New project started 18 Dec 2026 for the Fireworks Ultra-fast Buildathon
// (Indie track). Nexus integration is added after buildathon approval;
// no Nexus use is claimed in this version.
//
// Storefront + JSON API in one dependency-free Cloudflare Worker file.
// Buyers connect a wallet, pay per call in testnet QMS, and the gateway
// verifies the payment on-chain before executing the agent.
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
<title>QMS Agent Registry — pay per call</title>
<style>
  body{font-family:system-ui,sans-serif;margin:0;background:#0b1220;color:#e6edf7}
  header{padding:20px;max-width:960px;margin:auto;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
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
</style></head><body>
<header>
  <div><h1>🛡️ QMS Agent Registry</h1><div class="sub">AI agents for hire — pay per call in QMS testnet (chain 19480). No accounts, no API keys for buyers.</div></div>
  <button id="connect">Connect wallet</button>
</header>
<main>
  <div class="grid" id="agents"></div>
  <div class="panel">
    <h3 id="callTitle">Pick an agent</h3>
    <textarea id="input" placeholder="Input for the agent"></textarea>
    <p><button id="call" disabled>Pay &amp; call</button> <span id="status" class="sub"></span></p>
    <pre id="result" hidden></pre>
  </div>
  <div class="panel"><h3>History (this browser)</h3><div class="hist" id="history">No calls yet.</div></div>
</main>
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
  if (account) {
    try { await window.ethereum.request({ method: "wallet_revokePermissions", params: [{ eth_accounts: {} }] }); } catch (e) {}
    account = null; $("connect").textContent = "Connect wallet"; $("call").disabled = true;
    $("status").textContent = "Wallet disconnected."; return;
  }
  if (!window.ethereum) { $("status").textContent = "No wallet found. Install MetaMask and add QMS Testnet (chain 19480)."; return; }
  try {
    await window.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: "0x4c18" }] });
  } catch (e) {
    await window.ethereum.request({ method: "wallet_addEthereumChain", params: [{
      chainId: "0x4c18", chainName: "QMS Testnet",
      rpcUrls: ["https://rpc.testnet.qms.finance"], nativeCurrency: { name: "QMS", symbol: "QMS", decimals: 18 },
      blockExplorerUrls: ["https://testnet.qmsscan.io"] }] });
  }
  const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
  account = accounts[0];
  $("connect").textContent = account.slice(0,6) + "…" + account.slice(-4) + " · Disconnect";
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
</script></body></html>`;
