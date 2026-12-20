// Local tests for payment verification + agent execution with mocked RPC.
// Run: node test.mjs
import { AGENTS, PAY_TO, verifyPayment, handleCall, priceWei, handleRegister, handleDeposit, handleMachineCall } from "./worker.js";

let pass = 0, fail = 0;
const check = (name, cond) => { cond ? pass++ : fail++; console.log(`${cond ? "PASS" : "FAIL"} ${name}`); };

const sentinel = AGENTS.find((a) => a.id === "noa-sentinel");
const HASH = "0x" + "ab".repeat(32);
const FROM = "0x1111111111111111111111111111111111111111";

function mockRpc({ tx, receipt, balance = "0x29a2241af62c0000", owners = null, threshold = "0x2" }) {
  return async (url, opts) => {
    const { method, params } = JSON.parse(opts.body);
    let result = null;
    if (method === "eth_getTransactionByHash") result = tx;
    else if (method === "eth_getTransactionReceipt") result = receipt;
    else if (method === "eth_getBalance") result = balance;
    else if (method === "eth_getTransactionCount") result = "0x3";
    else if (method === "eth_call") {
      if (params[0].data === "0xa0e67e2b") result = owners ?? "0x";
      else if (params[0].data === "0xe75235b8") result = threshold;
      else result = "0x";
    }
    return { json: async () => ({ jsonrpc: "2.0", id: 1, result }) };
  };
}

const goodTx = { from: FROM, to: PAY_TO, value: "0x" + priceWei(sentinel).toString(16) };
const goodReceipt = { status: "0x1" };

// 1. Happy path
let r = await verifyPayment({ agent: sentinel, txHash: HASH, fetchFn: mockRpc({ tx: goodTx, receipt: goodReceipt }) });
check("valid payment accepted", r.ok && r.from === FROM);

// 2. Wrong recipient
r = await verifyPayment({ agent: sentinel, txHash: HASH, fetchFn: mockRpc({ tx: { ...goodTx, to: FROM }, receipt: goodReceipt }) });
check("wrong recipient rejected", !r.ok && /must be sent/.test(r.reason));

// 3. Underpaid
r = await verifyPayment({ agent: sentinel, txHash: HASH, fetchFn: mockRpc({ tx: { ...goodTx, value: "0x1" }, receipt: goodReceipt }) });
check("underpayment rejected", !r.ok && /too small/.test(r.reason));

// 4. Failed tx
r = await verifyPayment({ agent: sentinel, txHash: HASH, fetchFn: mockRpc({ tx: goodTx, receipt: { status: "0x0" } }) });
check("failed tx rejected", !r.ok && /failed/.test(r.reason));

// 5. Unconfirmed / not found
r = await verifyPayment({ agent: sentinel, txHash: HASH, fetchFn: mockRpc({ tx: goodTx, receipt: null }) });
check("unconfirmed tx rejected with retry hint", !r.ok && /not confirmed/.test(r.reason));
r = await verifyPayment({ agent: sentinel, txHash: HASH, fetchFn: mockRpc({ tx: null, receipt: null }) });
check("unknown tx rejected", !r.ok && /not found/.test(r.reason));

// 6. Bad hash format
r = await verifyPayment({ agent: sentinel, txHash: "0x123", fetchFn: mockRpc({}) });
check("malformed hash rejected", !r.ok);

// 7. Replay protection via KV
const store = new Map();
const kv = { get: async (k) => store.get(k) ?? null, put: async (k, v) => store.set(k, v), delete: async (k) => store.delete(k) };
const fetchFn = mockRpc({ tx: goodTx, receipt: goodReceipt });
r = await verifyPayment({ agent: sentinel, txHash: HASH, fetchFn, kv });
check("first use with KV accepted", r.ok);
r = await verifyPayment({ agent: sentinel, txHash: HASH, fetchFn, kv });
check("replay with same txHash rejected", !r.ok && /already used/.test(r.reason));

// 8. Full call: Sentinel report for a regular wallet
const wallet = "0x45da5577FD66CB726689723e83DE02C3cD1D340c";
let out = await handleCall({ agentId: "noa-sentinel", input: wallet, txHash: HASH }, {}, mockRpc({ tx: goodTx, receipt: goodReceipt }));
check("sentinel call returns report", out.status === 200 && /Security score/.test(out.body.result) && /regular wallet/.test(out.body.result));

// 9. Full call: Sentinel report for a 2-of-3 vault (mocked owners)
const owner = (n) => "0".repeat(24) + n.repeat(40);
const ownersHex = "0x" + (32).toString(16).padStart(64, "0") + (3).toString(16).padStart(64, "0") + owner("a") + owner("b") + owner("c");
out = await handleCall({ agentId: "noa-sentinel", input: wallet, txHash: HASH }, {}, mockRpc({ tx: goodTx, receipt: goodReceipt, owners: ownersHex, threshold: "0x2" }));
check("vault report shows 2 of 3 + strong score", out.status === 200 && /2 of 3/.test(out.body.result) && /100\/100 \(strong\)/.test(out.body.result));

// 10. Quote agent
const quote = AGENTS.find((a) => a.id === "quote-api");
const quoteTx = { from: FROM, to: PAY_TO, value: "0x" + priceWei(quote).toString(16) };
out = await handleCall({ agentId: "quote-api", input: "shipping", txHash: HASH }, {}, mockRpc({ tx: quoteTx, receipt: goodReceipt }));
check("quote call returns a quote", out.status === 200 && out.body.result.length > 10);

// 11. Gemini/Fireworks without keys -> refused BEFORE payment is consumed
const gem = AGENTS.find((a) => a.id === "gemini-flash");
const gemTx = { from: FROM, to: PAY_TO, value: "0x" + priceWei(gem).toString(16) };
const store2 = new Map();
const kv2 = { get: async (k) => store2.get(k) ?? null, put: async (k, v) => store2.set(k, v), delete: async (k) => store2.delete(k) };
out = await handleCall({ agentId: "gemini-flash", input: "hello", txHash: HASH }, { REGISTRY_KV: kv2 }, mockRpc({ tx: gemTx, receipt: goodReceipt }));
check("gemini without key refused before payment", out.status === 503 && /not configured/.test(out.body.error) && out.body.paymentTaken === false && store2.size === 0);
out = await handleCall({ agentId: "fireworks-model", input: "hello", txHash: HASH }, { REGISTRY_KV: kv2 }, mockRpc({ tx: gemTx, receipt: goodReceipt }));
check("fireworks without key refused before payment", out.status === 503 && /not configured/.test(out.body.error) && store2.size === 0);

// 11b. Executor failure releases the payment mark so the same tx can retry
out = await handleCall({ agentId: "noa-sentinel", input: "not-an-address", txHash: HASH }, { REGISTRY_KV: kv2 }, mockRpc({ tx: goodTx, receipt: goodReceipt }));
check("failed execution releases payment for retry", out.status === 502 && out.body.paymentReusable === true && store2.size === 0);

// 12. Unknown agent / bad input
out = await handleCall({ agentId: "nope", input: "x", txHash: HASH }, {}, mockRpc({}));
check("unknown agent rejected", out.status === 400);


// 13. Machine buyer: register -> top up 1 QMS -> call deducts -> refund on failure
const store3 = new Map();
const kv3 = { get: async (k) => store3.get(k) ?? null, put: async (k, v) => store3.set(k, v), delete: async (k) => store3.delete(k) };
const env3 = { REGISTRY_KV: kv3 };
store3.set(`addrname:${FROM}`, "testbot");
const keyTx = { from: FROM, to: PAY_TO, value: "0x" + (10n**15n).toString(16) }; // 0.001 QMS
let reg = await handleRegister({ label: "test-bot", ownerAddress: FROM, txHash: HASH }, env3, mockRpc({ tx: keyTx, receipt: goodReceipt }));
check("paid register issues qms_ key + agent wallet, hash only stored", reg.status === 201 && /^qms_[0-9a-f]{48}$/.test(reg.body.apiKey) && /^0x[0-9a-f]{40}$/.test(reg.body.agentWallet) && ![...store3.keys()].join().includes(reg.body.apiKey));
const key = reg.body.apiKey;
out = await handleMachineCall(key, { agentId: "quote-api", input: "x" }, env3, mockRpc({}));
check("machine call with empty balance asks deposit", out.status === 402 && /Please deposit/.test(out.body.error));
const depTx = { from: FROM, to: reg.body.agentWallet, value: "0x" + (10n**18n).toString(16) }; // 1 QMS to agent wallet
const HASH2 = "0x" + "cd".repeat(32);
out = await handleDeposit(key, { txHash: HASH2 }, env3, mockRpc({ tx: depTx, receipt: goodReceipt }));
check("deposit to agent wallet credits 1 QMS", out.status === 200 && out.body.balanceQms === "1.0");
out = await handleDeposit(key, { txHash: HASH2 }, env3, mockRpc({ tx: depTx, receipt: goodReceipt }));
check("deposit replay rejected", out.status === 402 && /already credited/.test(out.body.error));
out = await handleMachineCall(key, { agentId: "quote-api", input: "shipping" }, env3, mockRpc({}));
check("machine quote call deducts 0.2", out.status === 200 && out.body.balanceQms === "0.8" && out.body.result.length > 10);
out = await handleMachineCall(key, { agentId: "noa-sentinel", input: "bad" }, env3, mockRpc({}));
check("failed machine call refunds price", out.status === 502 && out.body.balanceQms === "0.8");
out = await handleMachineCall("qms_" + "0".repeat(48), { agentId: "quote-api", input: "x" }, env3, mockRpc({}));
check("unknown key rejected 401", out.status === 401);

console.log(`\n${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
