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
export const ESCROW_BYTECODE = "0x6080604052348015600e575f80fd5b5060405161095f38038061095f833981016040819052602b91604e565b5f80546001600160a01b0319166001600160a01b03929092169190911790556079565b5f60208284031215605d575f80fd5b81516001600160a01b03811681146072575f80fd5b9392505050565b6108d9806100865f395ff3fe60806040526004361061008f575f3560e01c8063791c27ef11610057578063791c27ef1461016e5780638aeac5011461018d578063d0e30db0146101b8578063e1e158a5146101c0578063ea156a9b146101db575f80fd5b806327e235e3146100935780632e1a7d4d146100d15780634113dab2146100f2578063570ca7351461010d5780636f09cf8014610143575b5f80fd5b34801561009e575f80fd5b506100be6100ad3660046107d3565b60016020525f908152604090205481565b6040519081526020015b60405180910390f35b3480156100dc575f80fd5b506100f06100eb3660046107f3565b6101f6565b005b3480156100fd575f80fd5b506100be674563918244f4000081565b348015610118575f80fd5b505f5461012b906001600160a01b031681565b6040516001600160a01b0390911681526020016100c8565b34801561014e575f80fd5b506100be61015d3660046107d3565b60036020525f908152604090205481565b348015610179575f80fd5b506100f061018836600461080a565b61039d565b348015610198575f80fd5b506100be6101a73660046107d3565b60026020525f908152604090205481565b6100f0610706565b3480156101cb575f80fd5b506100be670de0b6b3a764000081565b3480156101e6575f80fd5b506100be6702c68af0bb14000081565b60045460ff161561023a5760405162461bcd60e51b81526020600482015260096024820152681c99595b9d1c985b9d60ba1b60448201526064015b60405180910390fd5b6004805460ff1916600117905580158015906102645750335f908152600160205260409020548111155b6102b05760405162461bcd60e51b815260206004820152601b60248201527f696e73756666696369656e7420657363726f772062616c616e636500000000006044820152606401610231565b335f90815260016020526040812080548392906102ce908490610858565b90915550506040515f90339083908381818185875af1925050503d805f8114610312576040519150601f19603f3d011682016040523d82523d5f602084013e610317565b606091505b505090508061035a5760405162461bcd60e51b815260206004820152600f60248201526e1d1c985b9cd9995c8819985a5b1959608a1b6044820152606401610231565b60405182815233907f7084f5476618d8e60b11ef0d7d3f06914655adb8793e28ff7f018d4c76d505d59060200160405180910390a250506004805460ff19169055565b5f546001600160a01b031633146103e65760405162461bcd60e51b815260206004820152600d60248201526c37b7363c9037b832b930ba37b960991b6044820152606401610231565b60045460ff16156104255760405162461bcd60e51b81526020600482015260096024820152681c99595b9d1c985b9d60ba1b6044820152606401610231565b6004805460ff19166001179055801580159061044957506702c68af0bb1400008111155b6104955760405162461bcd60e51b815260206004820152601960248201527f616d6f756e742061626f7665207065722d63616c6c20636170000000000000006044820152606401610231565b6001600160a01b0383165f908152600160205260409020548111156104fc5760405162461bcd60e51b815260206004820152601b60248201527f696e73756666696369656e7420657363726f772062616c616e636500000000006044820152606401610231565b5f61050a6201518042610871565b6001600160a01b0385165f908152600360205260409020549091508114610551576001600160a01b0384165f90815260036020908152604080832084905560029091528120555b6001600160a01b0384165f90815260026020526040902054674563918244f400009061057e908490610890565b11156105c05760405162461bcd60e51b815260206004820152601160248201527019185a5b1e4818d85c081c995858da1959607a1b6044820152606401610231565b6001600160a01b0384165f90815260026020526040812080548492906105e7908490610890565b90915550506001600160a01b0384165f9081526001602052604081208054849290610613908490610858565b90915550506040515f906001600160a01b0385169084908381818185875af1925050503d805f8114610660576040519150601f19603f3d011682016040523d82523d5f602084013e610665565b606091505b50509050806106a85760405162461bcd60e51b815260206004820152600f60248201526e1d1c985b9cd9995c8819985a5b1959608a1b6044820152606401610231565b836001600160a01b0316856001600160a01b03167fc18352ae46a2296c951b2256c5ebc5b4546e6222fea2e4f36e824db9d44eb7ec856040516106ed91815260200190565b60405180910390a350506004805460ff19169055505050565b670de0b6b3a764000034101561075e5760405162461bcd60e51b815260206004820152601860248201527f6d696e696d756d206465706f736974206973203120514d5300000000000000006044820152606401610231565b335f908152600160205260408120805434929061077c908490610890565b909155505060405134815233907f2da466a7b24304f47e87fa2e1e5a81b9831ce54fec19055ce277ca2f39ba42c49060200160405180910390a2565b80356001600160a01b03811681146107ce575f80fd5b919050565b5f602082840312156107e3575f80fd5b6107ec826107b8565b9392505050565b5f60208284031215610803575f80fd5b5035919050565b5f805f6060848603121561081c575f80fd5b610825846107b8565b9250610833602085016107b8565b929592945050506040919091013590565b634e487b7160e01b5f52601160045260245ffd5b8181038181111561086b5761086b610844565b92915050565b5f8261088b57634e487b7160e01b5f52601260045260245ffd5b500490565b8082018082111561086b5761086b61084456fea2646970667358221220c65c29e4b0b958bfeeb6c671a55e80b69870956c91777f06e1db80753c589a8364736f6c634300081a0033";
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
    priceQms: "0.2",
    provider: "Bonyonk (pre-existing agent, listed here)",
  },
  {
    id: "quote-api",
    name: "Quote API",
    tagline: "One quote per call",
    description: "Returns a short builder quote. The original pay-per-call agent, now listed in the registry.",
    inputLabel: "Topic (optional)",
    priceQms: "0.2",
    provider: "Bonyonk (pre-existing agent, listed here)",
  },
  {
    id: "gemini-flash",
    name: "Gemini Flash",
    tagline: "General AI answers",
    description: "Ask a question, get a Gemini Flash answer. Requires the operator's GEMINI_API_KEY secret; buyers never see the key.",
    inputLabel: "Your question",
    priceQms: "0.2",
    provider: "Google Gemini via operator key (adapter)",
  },
  {
    id: "fireworks-model",
    name: "Fireworks Model",
    tagline: "Fast open-model answers",
    description: "Ask a question, get an answer from DeepSeek V4.1 Flash hosted on Fireworks. Buyers pay in QMS and never need their own API key.",
    inputLabel: "Your question",
    priceQms: "0.2",
    provider: "Fireworks open model via operator key",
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


// --- Sentry Agent Tracing (fail-open, metadata only) -----------------------
// One trace per paid agent call: root gen_ai.invoke_agent, one child
// gen_ai.chat (model agents, with real token usage) or gen_ai.execute_tool
// (Sentinel chain reads / quote lookup). No prompts, answers, wallet
// addresses, tx hashes, or API keys are ever sent. If SENTRY_DSN is unset
// or Sentry is unreachable, the agent call is completely unaffected.
const hexId = (bytes) => [...crypto.getRandomValues(new Uint8Array(bytes))]
  .map((b) => b.toString(16).padStart(2, "0")).join("");
export function newTrace(agent) {
  return { traceId: hexId(16), rootSpanId: hexId(8), agent,
           start: Date.now() / 1000, spans: [], status: "ok", errorType: null };
}
function traceSpan(trace, op, description, start, data, status = "ok") {
  if (!trace) return;
  trace.spans.push({ trace_id: trace.traceId, span_id: hexId(8),
    parent_span_id: trace.rootSpanId, op, description,
    start_timestamp: start, timestamp: Date.now() / 1000, status, data });
}
export function buildSentryEnvelope(trace, dsn) {
  const eventId = hexId(16);
  const rootData = { "gen_ai.operation.name": "invoke_agent",
    "gen_ai.agent.name": trace.agent.name, "registry.agent.id": trace.agent.id,
    "registry.price_qms": trace.agent.priceQms };
  if (trace.errorType) rootData["error.type"] = trace.errorType;
  if (trace.paymentKind) rootData["registry.payment_kind"] = trace.paymentKind;
  const payload = { event_id: eventId, timestamp: Date.now() / 1000,
    start_timestamp: trace.start, platform: "javascript",
    environment: "production", transaction: `invoke_agent ${trace.agent.name}`,
    contexts: { trace: { trace_id: trace.traceId, span_id: trace.rootSpanId,
      op: "gen_ai.invoke_agent", status: trace.status, data: rootData } },
    spans: trace.spans,
    sdk: { name: "qms-agent-registry.manual", version: "1.0.0" } };
  return [JSON.stringify({ event_id: eventId, sent_at: new Date().toISOString(), dsn }),
    JSON.stringify({ type: "transaction", content_type: "application/json" }),
    JSON.stringify(payload)].join("\n");
}
export async function sendSentryTrace(trace, env, fetchFn = fetch) {
  try {
    const dsn = env?.SENTRY_DSN;
    if (!dsn || !trace) return false;
    const u = new URL(dsn);
    const projectId = u.pathname.replace(/\//g, "");
    if (!u.username || !projectId) return false;
    const res = await fetchFn(`${u.protocol}//${u.host}/api/${projectId}/envelope/`, {
      method: "POST",
      headers: { "content-type": "application/x-sentry-envelope",
        "x-sentry-auth": `Sentry sentry_version=7, sentry_client=qms-agent-registry/1.0, sentry_key=${u.username}` },
      body: buildSentryEnvelope(trace, dsn),
    });
    return !!res?.ok;
  } catch { return false; }
}
async function tracedExecute(agent, input, env, fetchFn, paymentKind) {
  const trace = newTrace(agent);
  try {
    const result = await executeAgent(agent.id, input, env, fetchFn, trace);
    trace.status = "ok";
    return { result, trace };
  } catch (e) {
    trace.status = "internal_error";
    trace.errorType = /returned no answer/.test(e.message) ? "empty_model_answer"
      : /not configured/.test(e.message) ? "adapter_not_configured" : "agent_error";
    e.__trace = trace;
    throw e;
  } finally { trace.paymentKind = paymentKind; }
}

async function runSentinel(input, fetchFn, trace) {
  const address = (input || "").trim();
  if (!isAddress(address)) throw new Error("input must be a vault or wallet address (0x…40 hex)");
  if (trace) trace.__sentinelStart = Date.now() / 1000;
  const call = (data) => rpc(fetchFn, "eth_call", [{ to: address, data }, "latest"]).catch(() => "0x");
  const [balanceHex, nonceHex, ownersHex, thresholdHex] = await Promise.all([
    rpc(fetchFn, "eth_getBalance", [address, "latest"]),
    rpc(fetchFn, "eth_getTransactionCount", [address, "latest"]),
    call(SELECTORS.owners),
    call(SELECTORS.threshold),
  ]);
  const __t0 = trace?.__sentinelStart;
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
  traceSpan(trace, "gen_ai.execute_tool", "execute_tool qms_rpc_reads", __t0 || Date.now() / 1000, {
    "gen_ai.operation.name": "execute_tool", "gen_ai.tool.name": "qms_rpc_reads",
    "gen_ai.agent.name": "Noa Sentinel", "qms.chain_id": CHAIN_ID,
    "qms.rpc_calls": 4, "qms.is_multisig": owners.length > 0,
    "qms.signers": owners.length, "qms.threshold": threshold });
  return lines.join("\n");
}

const QUOTES = [
  "Ship the smallest thing that proves the idea, then let real users argue with it.",
  "A vault is only as strong as its weakest signer.",
  "Build in public, verify on-chain, trust the receipts.",
  "The best agent is the one whose payment you can audit.",
  "First mover in a small ecosystem beats tenth mover in a big one.",
];

function runQuote(input, trace) {
  const topic = (input || "").trim();
  const idx = Math.floor(Math.random() * QUOTES.length);
  traceSpan(trace, "gen_ai.execute_tool", "execute_tool quote_lookup", Date.now() / 1000, {
    "gen_ai.operation.name": "execute_tool", "gen_ai.tool.name": "quote_lookup",
    "gen_ai.agent.name": "Quote API" });
  return topic ? `On "${topic}": ${QUOTES[idx]}` : QUOTES[idx];
}

async function runGemini(input, env, fetchFn, trace) {
  if (!env?.GEMINI_API_KEY)
    throw new Error("Gemini Flash adapter is not configured yet (operator must set the GEMINI_API_KEY secret). Do not pay yet.");
  const __t0 = Date.now() / 1000;
  const res = await fetchFn(
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
    {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: "Context: QMS Network is a Layer-1 blockchain for the post-quantum era, testnet chain 19480. When the user asks about QMS, answer about that blockchain, not Quality Management System. Answer directly and concisely in the same language as the user, final answer only." }] }, contents: [{ parts: [{ text: String(input || "").slice(0, 4000) }] }] }),
    }
  );
  const out = await res.json();
  const text = out?.candidates?.[0]?.content?.parts?.map((p) => p.text).join("");
  const u = out?.usageMetadata || {};
  traceSpan(trace, "gen_ai.chat", "chat gemini-3.5-flash-lite", __t0, {
    "gen_ai.operation.name": "chat", "gen_ai.provider.name": "google",
    "gen_ai.request.model": "gemini-3.5-flash-lite",
    "gen_ai.response.model": out?.modelVersion || "gemini-3.5-flash-lite",
    "gen_ai.agent.name": "Gemini Flash",
    "gen_ai.usage.input_tokens": u.promptTokenCount ?? 0,
    "gen_ai.usage.output_tokens": u.candidatesTokenCount ?? 0,
    "gen_ai.usage.total_tokens": u.totalTokenCount ?? 0,
    "gen_ai.response.finish_reasons": JSON.stringify([out?.candidates?.[0]?.finishReason || "unknown"]),
    ...(text ? {} : { "error.type": "empty_model_answer" }) }, text ? "ok" : "internal_error");
  if (!text) throw new Error("Gemini returned no answer: " + JSON.stringify(out).slice(0,300));
  return text;
}

async function runFireworks(input, env, fetchFn, trace) {
  if (!env?.FIREWORKS_API_KEY)
    throw new Error("Fireworks adapter is not configured yet (Nexus access pending buildathon approval; operator must set the FIREWORKS_API_KEY secret). Do not pay yet.");
  const __t0 = Date.now() / 1000;
  const model = env.FIREWORKS_MODEL || "accounts/fireworks/models/deepseek-v4p1-flash";
  const res = await fetchFn("https://api.fireworks.ai/inference/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${env.FIREWORKS_API_KEY}` },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: "Context: QMS Network is a Layer-1 blockchain for the post-quantum era, testnet chain 19480. When the user asks about QMS, answer about that blockchain, not Quality Management System. Answer directly and concisely in the same language as the user, final answer only." },
        { role: "user", content: String(input || "").slice(0, 4000) },
      ],
      max_tokens: 4096,
      reasoning_effort: "low",
    }),
  });
  const out = await res.json();
  const msg = out?.choices?.[0]?.message;
  const text = msg?.content;
  const u = out?.usage || {};
  traceSpan(trace, "gen_ai.chat", `chat ${model}`, __t0, {
    "gen_ai.operation.name": "chat", "gen_ai.provider.name": "fireworks",
    "gen_ai.request.model": model,
    "gen_ai.response.model": out?.model || model,
    "gen_ai.agent.name": "Fireworks Model",
    "gen_ai.request.max_tokens": 4096,
    "gen_ai.usage.input_tokens": u.prompt_tokens ?? 0,
    "gen_ai.usage.output_tokens": u.completion_tokens ?? 0,
    "gen_ai.usage.total_tokens": u.total_tokens ?? 0,
    "gen_ai.response.finish_reasons": JSON.stringify([out?.choices?.[0]?.finish_reason || "unknown"]),
    ...(text ? {} : { "error.type": "empty_model_answer" }) }, text ? "ok" : "internal_error");
  if (!text) throw new Error("Fireworks returned no answer: " + JSON.stringify(out).slice(0, 300));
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

export async function executeAgent(agentId, input, env = {}, fetchFn = fetch, trace = null) {
  switch (agentId) {
    case "noa-sentinel": return runSentinel(input, fetchFn, trace);
    case "quote-api": return runQuote(input, trace);
    case "gemini-flash": return runGemini(input, env, fetchFn, trace);
    case "fireworks-model": return runFireworks(input, env, fetchFn, trace);
    default: throw new Error(`unknown agent: ${agentId}`);
  }
}


// --- Agent wallet generation (server-side, testnet custody) -----------------
// One connected wallet -> one registry name -> one agent wallet, immutable.
// The private key is generated and kept server-side in KV, never shown to
// the user and never returned by any endpoint.
const KECCAK_RC = [0x0000000000000001n,0x0000000000008082n,0x800000000000808an,0x8000000080008000n,0x000000000000808bn,0x0000000080000001n,0x8000000080008081n,0x8000000000008009n,0x000000000000008an,0x0000000000000088n,0x0000000080008009n,0x000000008000000an,0x000000008000808bn,0x800000000000008bn,0x8000000000008089n,0x8000000000008003n,0x8000000000008002n,0x8000000000000080n,0x000000000000800an,0x800000008000000an,0x8000000080008081n,0x8000000000008080n,0x0000000080000001n,0x8000000080008008n];
const KECCAK_RHO = [0,1,62,28,27,36,44,6,55,20,3,10,43,25,39,41,45,15,21,8,18,2,61,56,14];
const MASK64 = (1n<<64n)-1n;
const rotl64 = (x,n) => n===0n||n===0 ? x : (((x<<BigInt(n))|(x>>(64n-BigInt(n))))&MASK64);
export function keccak256(bytes) {
  const rate=136, st=new Array(25).fill(0n);
  const padded=[...bytes,0x01];
  while(padded.length%rate!==rate-1)padded.push(0);
  padded.push(0x80);
  for(let off=0;off<padded.length;off+=rate){
    for(let i=0;i<rate;i++) st[(i/8)|0] ^= BigInt(padded[off+i]) << BigInt(8*(i%8));
    for(let round=0;round<24;round++){
      const c=[],d=[];
      for(let x=0;x<5;x++) c[x]=st[x]^st[x+5]^st[x+10]^st[x+15]^st[x+20];
      for(let x=0;x<5;x++) d[x]=c[(x+4)%5]^rotl64(c[(x+1)%5],1);
      for(let x=0;x<5;x++)for(let y=0;y<5;y++)st[x+5*y]^=d[x];
      const b=new Array(25).fill(0n);
      for(let x=0;x<5;x++)for(let y=0;y<5;y++) b[y+5*((2*x+3*y)%5)]=rotl64(st[x+5*y],KECCAK_RHO[x+5*y]);
      for(let x=0;x<5;x++)for(let y=0;y<5;y++) st[x+5*y]=b[x+5*y]^((~b[((x+1)%5)+5*y])&b[((x+2)%5)+5*y])&MASK64;
      st[0]^=KECCAK_RC[round];
    }
  }
  const out=[];
  for(let i=0;i<32;i++) out.push(Number((st[(i/8)|0]>>BigInt(8*(i%8)))&0xffn));
  return new Uint8Array(out);
}
const SECP_P = 0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffefffffc2fn;
const SECP_N = 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n;
const SECP_G = [0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798n,
                0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8n];
const modP = (a) => ((a % SECP_P) + SECP_P) % SECP_P;
function invP(a){ let r=1n,b=modP(a),e=SECP_P-2n; while(e){ if(e&1n)r=modP(r*b); b=modP(b*b); e>>=1n;} return r; }
function pointAdd(p,q){
  if(!p)return q; if(!q)return p;
  const [x1,y1]=p,[x2,y2]=q;
  if(x1===x2 && modP(y1+y2)===0n) return null;
  const l = x1===x2 ? modP(3n*x1*x1*invP(2n*y1)) : modP((y2-y1)*invP(x2-x1));
  const x3=modP(l*l-x1-x2);
  return [x3, modP(l*(x1-x3)-y1)];
}
export function newAgentWallet() {
  let d=0n;
  while(d===0n||d>=SECP_N){ const b=crypto.getRandomValues(new Uint8Array(32)); d=BigInt("0x"+[...b].map(x=>x.toString(16).padStart(2,"0")).join("")); }
  let pt=null, add=SECP_G, k=d;
  while(k){ if(k&1n)pt=pointAdd(pt,add); add=pointAdd(add,add); k>>=1n; }
  const pub=new Uint8Array(64);
  const xb=pt[0].toString(16).padStart(64,"0"), yb=pt[1].toString(16).padStart(64,"0");
  for(let i=0;i<32;i++){ pub[i]=parseInt(xb.slice(i*2,i*2+2),16); pub[32+i]=parseInt(yb.slice(i*2,i*2+2),16); }
  const hash=keccak256(pub);
  const address="0x"+[...hash.slice(12)].map(x=>x.toString(16).padStart(2,"0")).join("");
  return { address, privateKey: "0x"+d.toString(16).padStart(64,"0") };
}
async function ensureAgentWallet(env, ownerAddress) {
  const owner=String(ownerAddress||"").toLowerCase();
  const raw=await env.REGISTRY_KV.get(`agentwallet:${owner}`);
  if(raw) return JSON.parse(raw);
  const w=newAgentWallet();
  const rec={ owner, address:w.address, privateKey:w.privateKey, createdAt:Date.now() };
  await env.REGISTRY_KV.put(`agentwallet:${owner}`, JSON.stringify(rec));
  return rec;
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

export async function handleRegister(body, env = {}, fetchFn = fetch) {
  const kv = env.REGISTRY_KV;
  if (!kv) return { status: 503, body: { ok: false, error: "machine keys need REGISTRY_KV bound" } };
  const owner = String(body?.ownerAddress || "").toLowerCase();
  if (!/^0x[0-9a-f]{40}$/.test(owner))
    return { status: 400, body: { ok: false, error: "connect your wallet and claim a registry name first" } };
  const name = await kv.get(`addrname:${owner}`);
  if (!name) return { status: 400, body: { ok: false, error: "claim a registry name first: one wallet, one name, one API key" } };
  // Creating an API key is paid: the wallet signs a 0.001 QMS transaction first.
  const probe = { id: "api-key", priceQms: "0.001" };
  const payment = await verifyPayment({ agent: probe, txHash: body?.txHash, fetchFn, kv });
  if (!payment.ok) return { status: 402, body: { ok: false, error: payment.reason } };
  if (payment.from.toLowerCase() !== owner)
    return { status: 402, body: { ok: false, error: "API key payment must come from your connected wallet" } };
  const agentWallet = await ensureAgentWallet(env, owner);
  const apiKey = newApiKey();
  const id = await sha256Hex(apiKey);
  await kv.put(`apikey:${id}`, JSON.stringify({ balanceWei: "0", label: String(body?.label || "").slice(0, 60), createdAt: Date.now(), owner, name, agentWallet: agentWallet.address }));
  return { status: 201, body: { ok: true, apiKey, balanceQms: "0", name, agentWallet: agentWallet.address,
    note: "Save this key now: it is shown once, only its hash is stored. Deposit at least 1 QMS to the escrow contract, then call agents with POST /api/machine-call." } };
}

async function loadAccount(apiKey, env) {
  if (!apiKey || !/^qms_[0-9a-f]{48}$/.test(apiKey)) return null;
  const id = await sha256Hex(apiKey);
  const raw = await env.REGISTRY_KV.get(`apikey:${id}`);
  return raw ? { id, ...JSON.parse(raw) } : null;
}
const saveAccount = (env, acct) => env.REGISTRY_KV.put(`apikey:${acct.id}`,
  JSON.stringify({ balanceWei: acct.balanceWei, label: acct.label, createdAt: acct.createdAt, owner: acct.owner || null, name: acct.name || null, agentWallet: acct.agentWallet || null }));

// Agent wallet: the buyer's OWN wallet linked to this API key account.
// Deposits go to that wallet, never to the operator. The operator never
// holds its key; the buyer funds it and can withdraw from it any time.
export async function handleAgentWallet(apiKey, body, env = {}, fetchFn = fetch) {
  if (!env.REGISTRY_KV) return { status: 503, body: { ok: false, error: "agent wallets need REGISTRY_KV bound" } };
  const acct = await loadAccount(apiKey, env);
  if (!acct) return { status: 401, body: { ok: false, error: "unknown API key" } };
  if (body && body.address !== undefined) {
    const addr = String(body.address || "").trim();
    if (!isAddress(addr)) return { status: 400, body: { ok: false, error: "agent wallet must be a 0x address you control" } };
    acct.agentWallet = addr;
    await saveAccount(env, acct);
  }
  let balanceQms = null;
  if (acct.agentWallet) {
    try { balanceQms = fmtQms(BigInt(await rpc(fetchFn, "eth_getBalance", [acct.agentWallet, "latest"]))); } catch {}
  }
  return { status: 200, body: { ok: true, agentWallet: acct.agentWallet || null, balanceQms,
    note: "Deposit QMS to your agent wallet address. It stays yours: fund it, spend per call, withdraw any time from that wallet. The registry never holds its key." } };
}

export async function handleBalance(apiKey, env = {}) {
  if (!env.REGISTRY_KV) return { status: 503, body: { ok: false, error: "machine keys need REGISTRY_KV bound" } };
  const acct = await loadAccount(apiKey, env);
  if (!acct) return { status: 401, body: { ok: false, error: "unknown API key" } };
  return { status: 200, body: { ok: true, balanceQms: fmtQms(acct.balanceWei), label: acct.label || "", createdAt: acct.createdAt, owner: acct.owner || null, name: acct.name || null } };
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

// Deposit: minimum 1 QMS sent to YOUR agent wallet. The confirmed deposit
// credits your call balance; calls are paid from that deposited balance.
export async function handleDeposit(apiKey, body, env = {}, fetchFn = fetch) {
  if (!env.REGISTRY_KV) return { status: 503, body: { ok: false, error: "deposits need REGISTRY_KV bound" } };
  const acct = await loadAccount(apiKey, env);
  if (!acct) return { status: 401, body: { ok: false, error: "unknown API key" } };
  if (!acct.agentWallet) return { status: 400, body: { ok: false, error: "no agent wallet on this account: claim a registry name first" } };
  const hash = String(body?.txHash || "").toLowerCase();
  if (!isTxHash(hash)) return { status: 400, body: { ok: false, error: "txHash must be a 0x-prefixed 32-byte hash" } };
  if (await env.REGISTRY_KV.get(`paid:${hash}`))
    return { status: 402, body: { ok: false, error: "deposit already credited" } };
  let tx, receipt;
  try {
    tx = await rpc(fetchFn, "eth_getTransactionByHash", [hash]);
    if (!tx) return { status: 402, body: { ok: false, error: "transaction not found on QMS testnet" } };
    receipt = await rpc(fetchFn, "eth_getTransactionReceipt", [hash]);
  } catch (e) { return { status: 402, body: { ok: false, error: `RPC error: ${e.message}` } }; }
  if (!receipt) return { status: 402, body: { ok: false, error: "transaction not confirmed yet, try again shortly" } };
  if (receipt.status !== "0x1") return { status: 402, body: { ok: false, error: "transaction failed on-chain" } };
  const escrowAddr = acct.owner ? await env.REGISTRY_KV.get("escrow:" + acct.owner.toLowerCase()) : null;
  const destOk = tx.to && (tx.to.toLowerCase() === acct.agentWallet.toLowerCase() ||
    (escrowAddr && tx.to.toLowerCase() === escrowAddr.toLowerCase()));
  if (!destOk)
    return { status: 402, body: { ok: false, error: `deposit must be sent to your agent wallet ${acct.agentWallet}` } };
  const valueWei = BigInt(tx.value);
  if (valueWei < 10n ** 18n) return { status: 402, body: { ok: false, error: "minimum deposit is 1 QMS" } };
  await env.REGISTRY_KV.put(`paid:${hash}`, JSON.stringify({ agent: "deposit", at: Date.now() }), { expirationTtl: 60 * 60 * 24 * 30 });
  acct.balanceWei = (BigInt(acct.balanceWei) + valueWei).toString();
  await saveAccount(env, acct);
  return { status: 200, body: { ok: true, depositedQms: fmtQms(valueWei), balanceQms: fmtQms(acct.balanceWei), agentWallet: acct.agentWallet } };
}

// Operator signer: releases escrow per machine call. Its key stays in KV,
// it only pays gas; escrow caps each release at 0.2 QMS.
async function ensureOperator(env) {
  const raw = await env.REGISTRY_KV.get("operator:signer");
  if (raw) return JSON.parse(raw);
  const w = newAgentWallet();
  const rec = { address: w.address, privateKey: w.privateKey, createdAt: Date.now() };
  await env.REGISTRY_KV.put("operator:signer", JSON.stringify(rec));
  return rec;
}
const hexBytes = (h) => new Uint8Array((h.replace(/^0x/, "").match(/../g) || []).map(x => parseInt(x, 16)));
function rlpEncode(item) {
  if (Array.isArray(item)) {
    const payload = item.map(rlpEncode).reduce((a, b) => [...a, ...b], []);
    if (payload.length < 56) return new Uint8Array([0xc0 + payload.length, ...payload]);
    const len = []; let n = payload.length;
    while (n) { len.unshift(n & 0xff); n >>= 8; }
    return new Uint8Array([0xf7 + len.length, ...len, ...payload]);
  }
  const bytes = item === 0n ? new Uint8Array(0)
    : typeof item === "bigint" ? hexBytes(item.toString(16).length % 2 ? "0" + item.toString(16) : item.toString(16))
    : item;
  if (bytes.length === 1 && bytes[0] < 0x80) return bytes;
  if (bytes.length < 56) return new Uint8Array([0x80 + bytes.length, ...bytes]);
  const len = []; let n = bytes.length;
  while (n) { len.unshift(n & 0xff); n >>= 8; }
  return new Uint8Array([0xb7 + len.length, ...len, ...bytes]);
}
function signTxHash(hash, privHex) {
  const d = BigInt(privHex), z = BigInt("0x" + [...hash].map(x => x.toString(16).padStart(2, "0")).join(""));
  while (true) {
    const kb = crypto.getRandomValues(new Uint8Array(32));
    const k = BigInt("0x" + [...kb].map(x => x.toString(16).padStart(2, "0")).join("")) % SECP_N;
    if (!k) continue;
    let pt = null, add = SECP_G, kk = k;
    while (kk) { if (kk & 1n) pt = pointAdd(pt, add); add = pointAdd(add, add); kk >>= 1n; }
    const r = pt[0] % SECP_N; if (!r) continue;
    let kinv = 1n, base = k, e = SECP_N - 2n;
    while (e) { if (e & 1n) kinv = kinv * base % SECP_N; base = base * base % SECP_N; e >>= 1n; }
    let s2 = kinv * ((z + r * d) % SECP_N) % SECP_N; if (!s2) continue;
    let rec = Number(pt[1] & 1n);
    if (s2 > SECP_N / 2n) { s2 = SECP_N - s2; rec ^= 1; }
    return { r, s: s2, rec };
  }
}
async function rpcCall(fetchFn, method, params) {
  const r = await fetchFn("https://rpc.testnet.qms.finance", { method: "POST",
    headers: { "content-type": "application/json", "user-agent": "Mozilla/5.0" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) });
  const d = await r.json();
  if (d.error) throw new Error(d.error.message || "rpc error");
  return d.result;
}
async function spendEscrow(env, fetchFn, owner, price, to = PAY_TO) {
  const escrow = await env.REGISTRY_KV.get("escrow:" + owner.toLowerCase());
  if (!escrow) return null;
  const op = await ensureOperator(env);
  const nonce = BigInt(await rpcCall(fetchFn, "eth_getTransactionCount", [op.address, "pending"]));
  const gasPrice = BigInt(await rpcCall(fetchFn, "eth_gasPrice", []));
  const data = hexBytes("0x791c27ef" + owner.slice(2).toLowerCase().padStart(64, "0") +
    to.slice(2).toLowerCase().padStart(64, "0") + price.toString(16).padStart(64, "0"));
  const tx = [nonce, gasPrice, 120000n, hexBytes(escrow), 0n, data, 19480n, 0n, 0n];
  const hash = keccak256(rlpEncode(tx));
  const sig = signTxHash(hash, op.privateKey);
  const signed = [nonce, gasPrice, 120000n, hexBytes(escrow), 0n, data,
    BigInt(19480 * 2 + 35 + sig.rec), sig.r, sig.s];
  const raw = "0x" + [...rlpEncode(signed)].map(x => x.toString(16).padStart(2, "0")).join("");
  const txHash = await rpcCall(fetchFn, "eth_sendRawTransaction", [raw]);
  for (let i = 0; i < 30; i++) {
    const receipt = await rpcCall(fetchFn, "eth_getTransactionReceipt", [txHash]);
    if (receipt) {
      if (receipt.status !== "0x1") throw new Error("escrow release failed on-chain");
      return txHash;
    }
    await new Promise(r2 => setTimeout(r2, 2000));
  }
  throw new Error("escrow release not confirmed in time");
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
    return { status: 402, body: { ok: false, error: `Please deposit at least 1 QMS to the escrow contract to call an agent. This call costs ${agent.priceQms} QMS and your deposited balance is ${fmtQms(acct.balanceWei)} QMS.` } };
  acct.balanceWei = (BigInt(acct.balanceWei) - price).toString();
  await saveAccount(env, acct);
  let escrowTx = null;
  try {
    if (acct.owner) {
      const fee = price / 10n;
      escrowTx = await spendEscrow(env, fetchFn, acct.owner, price - fee, PAY_TO);
      await spendEscrow(env, fetchFn, acct.owner, fee, "0x142290C42B273d657D71798e9522dFc72fF5dE5C");
    }
  } catch (e) {
    acct.balanceWei = (BigInt(acct.balanceWei) + price).toString();
    await saveAccount(env, acct);
    return { status: 502, body: { ok: false, error: "Escrow release failed: " + e.message + " Balance refunded.", balanceQms: fmtQms(acct.balanceWei) } };
  }
  try {
    const { result, trace } = await tracedExecute(agent, body.input, env, fetchFn, "machine");
    await sendSentryTrace(trace, env, fetchFn);
    await recordEvent(env, { agent: agent.id, priceWei: price.toString(), priceQms: agent.priceQms, buyer: `key:${acct.id}` });
    return { status: 200, body: { ok: true, agent: agent.id, priceQms: agent.priceQms, balanceQms: fmtQms(acct.balanceWei), escrowTx, result } };
  } catch (e) {
    if (e.__trace) await sendSentryTrace(e.__trace, env, fetchFn);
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
    const { result, trace } = await tracedExecute(agent, body.input, env, fetchFn, "human");
    await sendSentryTrace(trace, env, fetchFn);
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
    if (e.__trace) await sendSentryTrace(e.__trace, env, fetchFn);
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
  const probe = { id: "name-claim", priceQms: "0.001" };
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
  const agentWallet = await ensureAgentWallet(env, address);
  return { status: 201, body: { ok: true, name, address, agentWallet: agentWallet.address } };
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
    if (!found) return { status: 404, body: { ok: false, error: "no name for address", address } };
    const agentWallet = await ensureAgentWallet(env, address);
    return { status: 200, body: { ok: true, name: found, address, agentWallet: agentWallet.address } };
  }
  return { status: 400, body: { ok: false, error: "pass ?name= or ?address=" } };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/operator/withdraw" && request.method === "POST") {
      let body; try { body = await request.json(); } catch { return json({ ok: false, error: "invalid JSON" }, 400); }
      if (String(body?.ownerAddress || "").toLowerCase() !== PAY_TO.toLowerCase())
        return json({ ok: false, error: "only the registry owner can withdraw operator fees" }, 403);
      const op = await ensureOperator(env);
      const bal = BigInt(await rpcCall(fetch, "eth_getBalance", [op.address, "latest"]));
      const gasPrice = BigInt(await rpcCall(fetch, "eth_gasPrice", []));
      const amount = bal - gasPrice * 21000n;
      if (amount <= 0n) return json({ ok: false, error: "operator balance too low to withdraw" }, 400);
      const nonce = BigInt(await rpcCall(fetch, "eth_getTransactionCount", [op.address, "pending"]));
      const tx = [nonce, gasPrice, 21000n, hexBytes(PAY_TO), amount, new Uint8Array(0), 19480n, 0n, 0n];
      const sig = signTxHash(keccak256(rlpEncode(tx)), op.privateKey);
      const signed = [nonce, gasPrice, 21000n, hexBytes(PAY_TO), amount, new Uint8Array(0),
        BigInt(19480 * 2 + 35 + sig.rec), sig.r, sig.s];
      const raw = "0x" + [...rlpEncode(signed)].map(x => x.toString(16).padStart(2, "0")).join("");
      const txHash = await rpcCall(fetch, "eth_sendRawTransaction", [raw]);
      return json({ ok: true, txHash, amountQms: fmtQms(amount.toString()) });
    }
    if (url.pathname === "/api/operator" && request.method === "GET") {
      const op = await ensureOperator(env);
      return json({ ok: true, operator: op.address });
    }
    if (url.pathname === "/api/escrow" && request.method === "GET") {
      const owner = url.searchParams.get("address") || "";
      const addr = env.REGISTRY_KV && isAddress(owner)
        ? await env.REGISTRY_KV.get("escrow:" + owner.toLowerCase()) : null;
      return json({ ok: true, escrow: addr || null, bytecode: ESCROW_BYTECODE });
    }
    if (url.pathname === "/api/escrow" && request.method === "POST") {
      let body; try { body = await request.json(); } catch { return json({ ok: false, error: "invalid JSON" }, 400); }
      if (!isAddress(String(body?.ownerAddress || "")))
        return json({ ok: false, error: "ownerAddress must be your connected wallet" }, 400);
      const ownerName = await env.REGISTRY_KV.get("addrname:" + body.ownerAddress.toLowerCase());
      if (!ownerName) return json({ ok: false, error: "claim a registry name first: one wallet, one account, one escrow" }, 400);
      if (!isAddress(String(body?.address || ""))) return json({ ok: false, error: "escrow must be a 0x contract address" }, 400);
      await env.REGISTRY_KV.put("escrow:" + body.ownerAddress.toLowerCase(), body.address);
      return json({ ok: true, escrow: body.address });
    }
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
    if (url.pathname === "/api/deposit" && request.method === "POST") {
      let body; try { body = await request.json(); } catch { return json({ ok: false, error: "invalid JSON" }, 400); }
      const { status, body: out } = await handleDeposit(bearer, body, env);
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
    if (url.pathname === "/api/agent-wallet" && (request.method === "GET" || request.method === "POST")) {
      let body = null;
      if (request.method === "POST") { try { body = await request.json(); } catch { return json({ ok: false, error: "invalid JSON" }, 400); } }
      const { status, body: out } = await handleAgentWallet(bearer, body, env);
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
  <div><h1><img src="data:image/webp;base64,UklGRqAMAABXRUJQVlA4IJQMAABwNACdASqAAIAAPm0sk0YkIqGhLZoamIANiWgAyiva7+TpeX9wN5iXMH5Z9S3+S9q/3Ae4B+t3m6esn9iPUB+x/7b+0b6kfQZ/tH+A60T0Ev2v9Mj9yPgw/Z790vaH//V6t4xOZ32IoR9n/6rzN/4Hg78l9QL8Z/nX+v3yEAH1l/5HhQao/g72AOC8849gP83/9X1Lc9v1T7B369emZ7Kv3S9olC01qeu2zRiem4NlbZ3R9vdWOE8QX5axUcwUpcj1n9Ap7tNLqzcFtbp4alKA2fwryETE8NukfAMU7v0fjeejxrwY0unFXsNS+znIc5Jl2fuyPglecwE5i87jRYLdYhKFuRUVQQUHAycPJddL+TQaN3tvSNSdrlUSeNUAIlfVhA4VlT3ilBjlWBD8OM5pDHnVNUO8t5gwrScpQwB1w5qotBsqOBGh7pVLkgI3WyPBIKRLK+UdOGyeeA5ukULE/QhgeyPzrd1tusGMRRH86oKAswVjxd1uJEtPHXMVAk9/+BGQkw1BmxYsK9T6jSXfFWL5seKd+daWO1bqg8YLxu/CP+5J9+gHeJQwAAD+/HaP99vwh9tH9T/IUV6EJ03K7R+jKXgU5zNHRgYTSPv9xfNgsurTcw8c4GWDd8kJtHCI6xTb6Zfb7zuGPY+toLEU/5h37M7yWQ0lzUtEgOQZP9/U/xff2J6HUrVyYC9D0j6J9rQfcu9VFlm+KSx3RKt9cgCHv+ugra1lPXJXbjzn/+GuO44Sd6u49Ptx3Rr/3GH+/Ab5p/AFRcVdCR9L9S2gg7mBE+l187obN3KUzAfCelpECBSz7SCM9wbbJoc+t/H18nAH8unv48AAe4Kj9GVuK1kHPX7vZpbnxcH8rtpQYqlgszjxijr8SlPNqnrReaCkcoAuFYKMj7IFWCi7PaxiL8oqh04gr5uGEWbPnxIou52HzXnwIwm+rxG6092APaosDMfJRjlsGLIplpm0RFFMQlPpbP5qRJr+dr4oa4+PgdOVbDZN29LIXfSqH4WfSkUbCVkT3yqdX+EXvgYnlUkqdm0N2iCtM4jXFeFF5l/Mgxw8xgItx4cLbUxiGDMm//yUV+1S5ZHg3E9x5kEMZo+D42Co2FB6WnCRTKZyVIuheibx23xu+oakjyuJptUHg7XuO3Q51FL2bii/epTxQjFJdwghxfIsoznVbZV+oI/hZUbyiV4zL1roSd266yV72WFZ6RMRjUaXPdRH5hFPZxhqsF7lhGDPJBPJoNTZQWXNrzuSVRDP7tkxeVPCD8wm6N3QylTx0PHJ0YFJ/KR0lAIlNIcD6bCE+axCrI8feAxYTutbrh0Wn+UVMZhszh63mlk6dfoBEHK/Kf2ymLz8cH7U19GcXG24jUNdOa0KLDiHwgrbdvN8xodImal3XeUqZzGiMJ9SFBU0dre2Qd1zQodAijSApXn+o61wAEevtbUn8jMsH2kiZt+II74jdrCY37ylOR+4D9YJnBWPydv3fVgYiA67eRpffW2c7KHO5ekH7dgBZSwkSU7WB97BxcwAzOAfskEgrXejhbs5Dgq5b8LTRurDUKbhCX4G3mOeUqQ6yIr3R0MS9QIR1WAKI28Rb+VhDfvMmFWDMo2tngerxm7smIjMsdYqNZWq99Pi6LLSGjGh1NvP22qHdYAgYcZtIh+gPpBSybl0HguC1wR5LYYrqbMo21R6q5aMZ14NamWw8lXBeNYbdvsW/EM/azA4LYRPwIVVWVIKXeCHwolG+wuFYMoaDZr/1aAub/hy/si+ZqQ6K0VjiI8r/JCxc9k4UplXhOYJzdoIjcL/RqjTYUJwu11DQn0E3qNVPVKpcdMZDrK1xByJxY81iUKRQyANV9YNwDOykIKdano9JoWHQouxlRRnnfVFfjvuMUHdVHZ8le8eaA1PnWa5wsRxu+LpX69+JSvXYSunZO6siIlkgETJZ7UNez/dVT7glhf/BUj1y85akLbttZd1DOH5k318C3XGalbxRcQtvRE7QDNunh4q4qboCd0okqRmxdm/uMYJYy6VCq7Vul/dIdaJIk98/qcVwjxyk9bGSqqChU1yb5fjuVmQCBAZBIclg6uMuhQro9ja9S6QEpsn5NADQH+WX9/7eGMBgmI2k8wfTG9vvtHClg/Mm1D7LEIt6YNwmT0MWrJVdi3SeyPGZJypvDRSCTJ2Nu4Ngpe35K6IPjKlDy98Lx+Y8bi4nLoeyNLdKOI5bqKtpAm2Fomj79+Vx83cOtWC8yA3QfrZEeXGrubI03PehydWLvuABX7o7w39X1QMZzxPEK3GhMZ0m9a2CWdBnv4wJNlxuYEBTEMJ1eIn8wrwL9GJ4yJyqZEyhqweS+frq38IXlMa0anlD0R0fMM2jmZK7nGZCAXn271ebU7ujo2X6YATQJQykjCnK16WPZYso+zembWSB6nwHXOkwYqERBJ9y9VEruXnYBhgliA6/peH+4qVXYnB5GAy0aA09XWnqEhrL2RdVI0kOkh5pM9BNkWYH6paXIy8e13OrDIf9ZVB88wzq34jDa9cxU5qDfzve+lu0esaVH7BLlcrJLknfHg5iSwa9cmq0vUA+CGvVLpoxg/obphBCpxS4yd+JK1crAI5LHWN5kTEA4WQMbF5Xb34aZh3HQ8T5JzGdJw5vNR/SIq0incjCpmU1Xz3JkHnVUkQa+iu9dkdJkT5CqhSzlpnhGlxY3r3UbTvOfz24yffbXueAXTpMrE4SimQ5dHf0jh8/sU76FPKuX4fc9/RmYgwYOt4iUxnFiWKAUId6+QOBLQiXJHlh4+QMq0/U8d2s3xfpC8EobitbRH5t+QLqRDkHvdhOPy2SfD38NgMuppj5J4J8dG3+zux8tjbQD5h6U8lPPL5mNntQfN4mSwuxF73SfL+j0VZbPk7pYll61tpcf7F9M8kaW3LtcyRSVpMzH+bfopkz463kVkd9jLC5i9bq1As9Q2oScuHNL2lbwr4/dgQENnvFCpC4XwcV9HT5CvZSEv+GGNSh7a8+75N+PDUOFGKmBbnVRb63JUTj7V0yMGOm0UUmNz0+J0jBx+8GcGDHSYoYU8WsQ5R/pq3jBUp2WdrTP2H+BtEMwDRNNVXUQxZ0os4WWKo7cLdKAndLUmVehxiy8cAUCufRzH0PnrDM3yMkjYIYQy6iAQzRHWeMKQZx/b1HJrXiLXZ+cdfk0PcRuEerSWkmeCq7Zitv7qBQdNfcNowiGBagc0sjJLuDiDtxMsRlr2dRA5GyTlnWqD5RT4HR7RrFU2tVNKyyb0r4mCIWtDFt/JVl7y5wlHK4HSzGHfwwR+qVElK64+76FTMCrD7voV6znrDS8a2Z3Qw2qUSreR7LRuEjjBsjyQI8Y/cQ1pgCU+A+TCdhSNPU1tkHDtHvu4bhWvwzoIPvfbjn4eGZ2jv5hGlSr++n8VltbBA1gnmBF+uPYTXmfuryOhlkJZ3scfvuNNFmO+44UWllLTnwy0iADvfqODDkfCv7jH1XPYyD4+B+434BSM/XJtVGEbDH/QKuQb+PgiwhvT4i147FmHO9wYIhqnAtNZjsYSsaZKP4KpNVg7coIayb6HoF7fmwTOYMkCCL+Lus5kjwgtoDeCFg1Ma67yXpXu29P8osL1vEbP/WeW4tAvkD1pJoc+9ZeqGFVi589NEKSnMMAl0e/zZSxN00vD85+zY8yTR86StjV2MyR/h3ElU8PJ0OIQwvOw2jG+/lMTHwD2yv3fiFyUXE4sSr368JOGMwELSHE/sTyfl6WmyA9cl+ZEtwy2/bgX71w1oQ0pIdwhN90BNsyUpFFKLx7eIiOZ8N1nx6fIyuNmtZi9WQBW2IvBvLA5ZajAiwFPXU85umHfY6SANlN/7NYnwVY4hiBtKe5YBvBp2ltixaoOCglqMBMIG2XkAKLE1gPzYpf2k+6olxIr5lh3fp3ibDsooMJXAVhDwZKcydb1a6AeC/g2U2fgbg2vsfrv9VTaNKRA/tY6yyYmk+WYgyQuLrVud4NASrFmwCjQGzI+/MrNWxDMHyVlfDFXdaeK+URuCFrYJLoy4ExQNA1o17WbxdYY8964gzVm/c6jWwUSaif/mQ1lBlD8cmcLN9L807UE7EVPtn58PncQwpLMOcKxhZr0J2tZcE1snG4z8oefYUrOIh9k2ClqmUlmNTlZvbjEeP4ePy5QbKJTn2GqGgpsNnLpKQTvvN4PUuOpGWv7OzKItNakwHZHAPbrrDEEgZJf6TTILO+tmw5jQVhhdiY6sUSW8XaBfvhQiqj63Q/8Osr4KpwV3eAQ52YFr45D1MafzjVK7oVEvgAAA" alt="Noa Sentinel owl shield" style="width:56px;height:56px;border-radius:14px;vertical-align:middle;margin-right:12px">QMS Agent Registry</h1><div class="sub">AI agents for hire — pay per call in QMS testnet (chain 19480). Humans pay per call from their wallet. Machines register once for an API key and top up on-chain.</div></div>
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
    <div id="callAgents" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"></div>
    <textarea id="input" placeholder="Input for the agent"></textarea>
    <p><button id="call" disabled>Pay &amp; call</button> <span id="status" class="sub"></span></p>
    <pre id="result" hidden></pre>
  </div>
  <div class="panel" id="historyPanel" data-page="profile"><h3>History (this browser)</h3><div class="hist" id="history">No calls yet.</div></div>
  <section id="keyPanel" data-page="router" style="margin-top:28px;border:1px solid #2a3f3a;border-radius:14px;padding:18px">
    <h2>Machine buyers: create your API key</h2>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <input id="projectName" placeholder="Project name" maxlength="40" autocomplete="off" style="flex:1;min-width:200px;box-sizing:border-box;background:#0b1220;color:#e6edf7;border:1px solid #22314f;border-radius:10px;padding:10px">
      <button id="createKey">Create API key</button>
    </div>
    <pre id="keyOut" hidden></pre>
    <p class="sub">Platform fee: 10% of every agent call goes to the registry vault; the seller receives 90%.</p>
  </section>
      <div class="panel" id="myKeyPanel" data-page="router"><h3>My API key</h3>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <input id="myKey" type="password" placeholder="qms_…" autocomplete="off" style="flex:1;min-width:220px;box-sizing:border-box;background:#0b1220;color:#e6edf7;border:1px solid #22314f;border-radius:10px;padding:10px">
      <button id="toggleKey" type="button">👁 Show</button><button id="copyKey" type="button">Copy API key</button>
      <button id="checkBalance" type="button">Check balance</button>
    </div>
    <p id="balanceOut" class="sub"></p><div id="keyList"></div><div class="hist" id="accountHistory"></div>
  </div>
  <div class="panel" id="agentWalletPanel" data-page="router"><h3>Deposit to escrow</h3>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <input id="agentWalletInput" placeholder="Escrow contract address" readonly autocomplete="off" style="flex:1;min-width:220px;box-sizing:border-box;background:#0b1220;color:#e6edf7;border:1px solid #22314f;border-radius:10px;padding:10px">
      <button id="copyEscrow" type="button">Copy escrow wallet</button><button id="depositAgentWallet" type="button">Deposit 1 QMS</button>
    </div>
    <p id="agentWalletOut" class="sub"></p>
  </div>
  <div class="panel" id="escrowPanel" data-page="profile"><h3>Escrow contract</h3>
    <p class="sub">Deposits are held by this contract under your address, not by the operator. Calls release at most 0.2 QMS each, and you can withdraw your remaining balance any time.</p>
    <p><button id="deployEscrow" type="button">Deploy escrow contract</button>
    <button id="withdrawEscrow" type="button">Withdraw my escrow balance</button></p>
    <p id="escrowOut" class="sub"></p>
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
  $("callAgents").innerHTML = agents.map(a =>
    '<button type="button" data-call-agent="' + a.id + '">' + a.name + " · " + a.priceQms + " QMS</button>").join("");
  document.querySelectorAll("[data-call-agent]").forEach(b => b.onclick = () => select(b.dataset.callAgent));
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
  $("connect").textContent = account.slice(0,6) + "…" + account.slice(-4); showPage("profile"); loadProfile(); refreshAgentWallet();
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
    const pendingKey = "registry-pending-tx:" + String(account).toLowerCase() + ":" + selected.id;
    let txHash = localStorage.getItem(pendingKey);
    if (!txHash) {
      $("status").textContent = "Confirm the " + selected.priceQms + " QMS payment in your wallet…";
      txHash = await window.ethereum.request({ method: "eth_sendTransaction",
        params: [{ from: account, to: PAY_TO, value: toWeiHex(selected.priceQms) }] });
      localStorage.setItem(pendingKey, txHash);
    } else {
      $("status").textContent = "Retrying with your earlier payment, no new charge…";
    }
    $("status").textContent = "Payment sent, waiting for confirmation and agent result…";
    for (let i = 0; i < 30; i++) {
      const r = await fetch("/api/call", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ agentId: selected.id, input: $("input").value, txHash }) });
      const d = await r.json();
      if (r.status === 402 && /not confirmed/.test(d.error || "")) { await new Promise(s => setTimeout(s, 2000)); continue; }
      if (!d.ok) {
        // Keep the payment for retry only while it can still succeed:
        // executor failure (paymentReusable), agent unavailable, or a
        // transient RPC error. A used/failed/wrong payment can never
        // succeed, so clear it instead of trapping every later click.
        if (!(d.paymentReusable || d.paymentTaken === false || /^RPC error/.test(d.error || "")))
          localStorage.removeItem(pendingKey);
        throw new Error(d.error || "call failed");
      }
      localStorage.removeItem(pendingKey);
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
    const out0 = $("keyOut"); out0.hidden = false;
    if (!account) { out0.textContent = "Connect your wallet and claim your registry name first."; return; }
    out0.textContent = "Confirm the 0.001 QMS API key payment in your wallet…";
    let txHash;
    try { txHash = await window.ethereum.request({ method: "eth_sendTransaction",
      params: [{ from: account, to: PAY_TO, value: toWeiHex("0.001") }] }); }
    catch (e) { out0.textContent = "Error: " + e.message; return; }
    out0.textContent = "Payment sent. Creating your API key after confirmation…";
    let r, d;
    for (let i = 0; i < 30; i++) {
      r = await fetch("/api/register", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ ownerAddress: account, txHash }) });
      d = await r.json();
      if (!(r.status === 402 && /not confirmed/.test(d.error || ""))) break;
      await new Promise(s2 => setTimeout(s2, 2000));
    }
    const out = $("keyOut"); out.hidden = false;
    if (d.apiKey) {
      const keys = JSON.parse(localStorage.getItem("registry-api-keys") || "[]")
        .map(k => typeof k === "string" ? { key: k, name: "Project" } : k);
      if (!keys.some(k => k.key === d.apiKey))
        keys.push({ key: d.apiKey, name: ($("projectName").value.trim() || "Project"), owner: account });
      localStorage.setItem("registry-api-keys", JSON.stringify(keys));
      localStorage.setItem("registry-api-key", d.apiKey); $("myKey").value = d.apiKey;
      renderKeyList();
    }
    out.textContent = d.apiKey ? "API key created and saved hidden in My API key below. Use the Show button there only when you need it." : JSON.stringify(d, null, 2);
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
        $("nameStatus").textContent = "Done. Name claimed.";
        break;
      }
    } catch (e) { $("nameStatus").textContent = "Error: " + e.message; }
  };
  const savedKey = null;
  const ownerChecked = new Set();
  function renderKeyList() {
    let allKeys = [];
    try { allKeys = JSON.parse(localStorage.getItem("registry-api-keys") || "[]")
      .map(k => typeof k === "string" ? { key: k, name: "Project" } : k); } catch {}
    if (account) for (const k of allKeys) {
      if (!k.owner && !ownerChecked.has(k.key)) {
        ownerChecked.add(k.key);
        fetch("/api/balance", { headers: { authorization: "Bearer " + k.key } })
          .then(r => r.json()).then(d => {
            if (d.ok && d.owner) {
              const cur = JSON.parse(localStorage.getItem("registry-api-keys") || "[]")
                .map(x => typeof x === "string" ? { key: x, name: "Project" } : x);
              const hit = cur.find(x => x.key === k.key);
              if (hit && !hit.owner) { hit.owner = d.owner; localStorage.setItem("registry-api-keys", JSON.stringify(cur)); }
              renderKeyList();
            }
          }).catch(() => {});
      }
    }
    const keys = account ? allKeys.filter(k => k.owner && k.owner.toLowerCase() === account.toLowerCase()) : [];
    $("keyList").innerHTML = keys.map((k, i) =>
      '<div style="display:flex;gap:8px;align-items:center;margin:6px 0;flex-wrap:wrap">' +
      '<span data-use-key="' + i + '" style="cursor:pointer" title="Make active">' + k.name + " · ••••" + k.key.slice(-4) + "</span>" +
      '<button type="button" data-copy-key="' + i + '" style="background:transparent;border:1px solid #334155;padding:6px 8px" title="Copy API key" aria-label="Copy API key"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg></button>' +
      '<button type="button" data-del-key="' + i + '" style="background:transparent;border:1px solid #334155;padding:6px 8px" title="Delete API key" aria-label="Delete API key"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M6 6l1 14h10l1-14"/><path d="M10 11v6M14 11v6"/></svg></button>' +
      "</div>").join("") ||
      '<p class="sub">No API keys saved in this browser yet.</p>';
    document.querySelectorAll("[data-use-key]").forEach(b => b.onclick = () => {
      $("myKey").value = keys[Number(b.dataset.useKey)].key;
      localStorage.setItem("registry-api-key", $("myKey").value);
      $("balanceOut").textContent = "Active key: ••••" + $("myKey").value.slice(-4);
    });
    document.querySelectorAll("[data-copy-key]").forEach(b => b.onclick = async () => {
      await navigator.clipboard.writeText(keys[Number(b.dataset.copyKey)].key);
      $("balanceOut").textContent = "API key copied.";
    });
    document.querySelectorAll("[data-del-key]").forEach(b => b.onclick = async () => {
      const i = Number(b.dataset.delKey);
      const d = await (await fetch("/api/balance", { headers: { authorization: "Bearer " + keys[i].key } })).json();
      const bal = d.ok ? d.balanceQms : "?";
      if (!confirm("Delete this API key from this browser? Its deposited balance is " + bal + " QMS. Deleting here does not withdraw it.")) return;
      const removed = keys[i].key;
      const remaining = allKeys.filter(k => k.key !== removed);
      localStorage.setItem("registry-api-keys", JSON.stringify(remaining));
      const mineLeft = remaining.filter(k => account && k.owner && k.owner.toLowerCase() === account.toLowerCase());
      if (localStorage.getItem("registry-api-key") === removed)
        localStorage.setItem("registry-api-key", mineLeft[0]?.key || "");
      if ($("myKey").value && !mineLeft.some(k => k.key === $("myKey").value)) {
        $("myKey").value = mineLeft[0]?.key || "";
        localStorage.setItem("registry-api-key", $("myKey").value);
      }
      renderKeyList();
      $("balanceOut").textContent = "API key deleted from this browser.";
    });
  }
  renderKeyList();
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
  async function refreshAgentWallet() {
    if (!account) { $("agentWalletInput").value = ""; }
    else {
      try { const esc0 = await (await fetch("/api/escrow?address=" + account)).json();
        $("agentWalletInput").value = esc0.escrow || ""; } catch {}
    }
    const key = $("myKey").value.trim();
    if (!key) {
      if (account) {
        const dd = await (await fetch("/api/name?address=" + account)).json();
        if (dd.ok) { const esc = await (await fetch("/api/escrow?address=" + (account || ""))).json(); $("agentWalletInput").value = esc.escrow || "";
          $("agentWalletOut").textContent = "Create your API key, then deposit at least 1 QMS to escrow.";
          return dd; }
      }
      $("agentWalletOut").textContent = "Connect your wallet and claim your name to deposit.";
      return null;
    }
    const r = await fetch("/api/agent-wallet", { headers: { authorization: "Bearer " + key } });
    const d = await r.json();
    if (!d.ok) { $("agentWalletOut").textContent = "Error: " + (d.error || "unknown key"); return null; }
    const esc = await (await fetch("/api/escrow?address=" + (account || ""))).json();
    $("agentWalletInput").value = esc.escrow || "";
    $("agentWalletOut").textContent = "";
    return d;
  }
  $("copyKey").onclick = async () => {
    const key = $("myKey").value.trim();
    if (!key) { $("balanceOut").textContent = "No API key to copy yet."; return; }
    await navigator.clipboard.writeText(key);
    $("balanceOut").textContent = "API key copied.";
  };
  $("copyEscrow").onclick = async () => {
    const addr = $("agentWalletInput").value.trim();
    if (!addr) { $("agentWalletOut").textContent = "Escrow wallet not loaded yet."; return; }
    await navigator.clipboard.writeText(addr);
    $("agentWalletOut").textContent = "Escrow wallet copied: " + addr;
  };
  $("depositAgentWallet").onclick = async () => {
    const d = await refreshAgentWallet();
    if (!d || !d.agentWallet) { $("agentWalletOut").textContent = "Create your API key first, then deposit."; return; }
    if (!account) { $("agentWalletOut").textContent = "Connect your main wallet first (top right), then deposit."; return; }
    try {
      $("agentWalletOut").textContent = "Confirm the 1 QMS deposit to escrow in MetaMask…";
      const esc = await (await fetch("/api/escrow?address=" + (account || ""))).json();
      const txHash = esc.escrow
        ? await window.ethereum.request({ method: "eth_sendTransaction",
            params: [{ from: account, to: esc.escrow, value: toWeiHex("1"), data: "0xd0e30db0" }] })
        : await window.ethereum.request({ method: "eth_sendTransaction",
            params: [{ from: account, to: d.agentWallet, value: toWeiHex("1") }] });
      $("agentWalletOut").textContent = "Deposit sent. Crediting your call balance after confirmation…";
      const key = $("myKey").value.trim();
      for (let i = 0; i < 30; i++) {
        const r = await fetch("/api/deposit", { method: "POST",
          headers: { "content-type": "application/json", authorization: "Bearer " + key },
          body: JSON.stringify({ txHash }) });
        const dd = await r.json();
        if (dd.ok) { $("agentWalletOut").textContent = "Deposited " + dd.depositedQms + " QMS to escrow. Call balance: " + dd.balanceQms + " QMS."; break; }
        if (!/not confirmed/.test(dd.error || "")) { $("agentWalletOut").textContent = "Error: " + dd.error; break; }
        await new Promise(s2 => setTimeout(s2, 2000));
      }
    } catch (e) { $("agentWalletOut").textContent = "Error: " + e.message; }
  };
  (async () => {
    const esc = await (await fetch("/api/escrow?address=" + (account || ""))).json();
    $("agentWalletInput").value = esc.escrow || "";
    refreshAgentWallet();
  })();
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
  renderKeyList();
  if (!account) return;
  let nameText = "No registry name yet. Claim one below.";
  try {
    const d = await (await fetch("/api/name?address=" + account)).json();
    if (d.ok) nameText = "Registry name: " + d.name;
  } catch {}
  $("profileInfo").textContent = nameText + " · Wallet: " + account;
  $("namePanel").hidden = nameText.startsWith("Registry name:");
  try {
    const d = await (await fetch("/api/history?address=" + account)).json();
    if (d.ok) $("history").innerHTML = d.history.length
      ? d.history.map(h => "<div>" + new Date(h.at).toLocaleString() + " — " + h.agent + " — " + h.priceQms + " QMS</div>").join("")
      : "No calls from this wallet yet.";
  } catch {}
}
$("disconnectBtn").onclick = async () => {
  try { await window.ethereum.request({ method: "wallet_revokePermissions", params: [{ eth_accounts: {} }] }); } catch (e) {}
  account = null; $("connect").textContent = "Connect wallet"; $("call").disabled = true; $("myKey").value = "";
  $("agentWalletInput").value = ""; $("agentWalletOut").textContent = ""; $("balanceOut").textContent = "";
  $("history").innerHTML = ""; $("escrowOut").textContent = ""; renderKeyList();
};
async function loadEscrow() {
  try {
    const d = await (await fetch("/api/escrow?address=" + (account || ""))).json();
    $("escrowOut").textContent = d.escrow ? "Escrow contract: " + d.escrow : "Escrow contract not deployed yet.";
    return d;
  } catch { return {}; }
}
$("deployEscrow").onclick = async () => {
  if (!account) { $("escrowOut").textContent = "Connect your wallet first."; return; }
  const d = await loadEscrow();
  if (d.escrow) {
    let replaceOld = false;
    try {
      const opNow = await (await fetch("/api/operator")).json();
      const cur = await window.ethereum.request({ method: "eth_call",
        params: [{ to: d.escrow, data: "0x570ca735" }, "latest"] });
      const curOperator = "0x" + String(cur).slice(-40);
      if (opNow.operator && String(cur).length === 66 && curOperator.toLowerCase() !== opNow.operator.toLowerCase())
        replaceOld = confirm("Escrow lama operatornya bukan server, jadi pelepasan per panggilan akan gagal. Deploy escrow baru? Tarik dulu saldo escrow lama kalau masih ada, karena sesudah ini registry menunjuk escrow baru.");
    } catch (e) {}
    if (!replaceOld) { $("escrowOut").textContent = "Escrow already deployed: " + d.escrow; return; }
  }
  try {
    $("escrowOut").textContent = "Confirm the escrow deployment in MetaMask…";
    const op = await (await fetch("/api/operator")).json();
    const operator = op.operator.slice(2).toLowerCase().padStart(64, "0");
    const txHash = await window.ethereum.request({ method: "eth_sendTransaction",
      params: [{ from: account, data: d.bytecode + operator }] });
    $("escrowOut").textContent = "Deploy sent. Waiting for the contract address…";
    for (let i = 0; i < 30; i++) {
      const receipt = await window.ethereum.request({ method: "eth_getTransactionReceipt", params: [txHash] });
      if (receipt && receipt.contractAddress) {
        const r = await fetch("/api/escrow", { method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ ownerAddress: account, address: receipt.contractAddress }) });
        const dd = await r.json();
        $("escrowOut").textContent = dd.ok ? "Escrow live: " + dd.escrow : "Deployed at " + receipt.contractAddress + " but saving failed: " + dd.error;
        if (dd.ok) $("agentWalletInput").value = dd.escrow;
        return;
      }
      await new Promise(s2 => setTimeout(s2, 2000));
    }
    $("escrowOut").textContent = "Deploy still confirming. Refresh in a minute.";
  } catch (e) { $("escrowOut").textContent = "Error: " + e.message; }
};
$("withdrawEscrow").onclick = async () => {
  if (!account) { $("escrowOut").textContent = "Connect your wallet first."; return; }
  const d = await loadEscrow();
  if (!d.escrow) { $("escrowOut").textContent = "Escrow contract not deployed yet."; return; }
  try {
    const balHex = await window.ethereum.request({ method: "eth_call",
      params: [{ to: d.escrow, data: "0x27e235e3" + account.slice(2).toLowerCase().padStart(64, "0") }, "latest"] });
    const wei = BigInt(balHex);
    if (wei === 0n) { $("escrowOut").textContent = "No escrow balance for this wallet. Connect the wallet that deposited."; return; }
    const data = "0x2e1a7d4d" + wei.toString(16).padStart(64, "0");
    await window.ethereum.request({ method: "eth_sendTransaction",
      params: [{ from: account, to: d.escrow, data }] });
    $("escrowOut").textContent = "Withdrawn " + (Number(wei) / 1e18) + " QMS from escrow to your wallet.";
  } catch (e) { $("escrowOut").textContent = "Error: " + e.message; }
};
if (window.ethereum?.on) window.ethereum.on("accountsChanged", (accts) => {
  $("myKey").value = ""; $("agentWalletInput").value = ""; $("balanceOut").textContent = "";
  if (!accts || !accts[0]) {
    account = null; $("connect").textContent = "Connect wallet"; $("call").disabled = true;
    $("history").innerHTML = ""; $("escrowOut").textContent = ""; renderKeyList(); return;
  }
  account = accts[0];
  $("connect").textContent = account.slice(0,6) + "…" + account.slice(-4);
  loadProfile(); refreshAgentWallet(); loadEscrow();
});
loadEscrow();
showPage("home");
</script></body></html>`;
