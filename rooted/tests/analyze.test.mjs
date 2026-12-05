import assert from "node:assert/strict";
import test from "node:test";
import { POST } from "../src/app/api/analyze/route.ts";

test("scanner handles malformed provider results without crashing", async () => {
  const originalFetch = globalThis.fetch;
  const originalKey = process.env.NVIDIA_API_KEY;
  process.env.NVIDIA_API_KEY = "test-only";
  try {
    for (const [payload, status] of [[null, 422], [{ name: "Test shampoo", ingredients: [], bestFor: "wrong shape", consider: {} }, 200]]) {
      let calls = 0;
      globalThis.fetch = async (url, options) => {
        assert.equal(url, "https://integrate.api.nvidia.com/v1/chat/completions");
        assert.equal(options.headers.Authorization, "Bearer test-only");
        const sent = JSON.parse(options.body);
        assert.equal(sent.stream, false);
        assert.ok(sent.model.includes("vision"));
        assert.match(sent.messages[0].content[1].image_url.url, /^data:image\/jpeg;base64,/);
        return ++calls === 1
        ? Response.json({ error: "Temporarily busy" }, { status: 503 })
        : Response.json({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(payload) } }] });
      };
      const body = new FormData();
      body.append("image", new File([new Uint8Array([255, 216, 255, 0])], "test.jpg", { type: "image/jpeg" }));
      const result = await POST(new Request("http://localhost/api/analyze", { method: "POST", body }));
      assert.equal(result.status, status);
      assert.equal(calls, 2, "temporary provider failures are retried once");
      if (status === 200) {
        const product = await result.json();
        assert.deepEqual(product.bestFor, []);
        assert.deepEqual(product.consider, []);
      }
    }
    for (const [providerStatus, expected] of [[429, /request limit/], [401, /not configured/], [403, /not configured/]]) {
      globalThis.fetch = async () => Response.json({}, { status: providerStatus });
      const body = new FormData();
      body.append("image", new File([new Uint8Array([255, 216, 255, 0])], "test.jpg", { type: "image/jpeg" }));
      const result = await POST(new Request("http://localhost/api/analyze", { method: "POST", body }));
      assert.equal(result.status, 502);
      assert.match((await result.json()).error, expected);
    }
  } finally {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.NVIDIA_API_KEY;
    else process.env.NVIDIA_API_KEY = originalKey;
  }
});

test("scanner uses an OpenAI-compatible proxy when SCANNER_* is set", async () => {
  const keys = ["SCANNER_API_BASE", "SCANNER_API_KEY", "SCANNER_MODEL", "NVIDIA_API_KEY"];
  const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
  const originalFetch = globalThis.fetch;
  Object.assign(process.env, { SCANNER_API_BASE: "https://proxy.example.test/v1/", SCANNER_API_KEY: "proxy-key", SCANNER_MODEL: "my-vision-model" });
  delete process.env.NVIDIA_API_KEY;
  try {
    let seen;
    globalThis.fetch = async (url, options) => {
      const sent = JSON.parse(options.body);
      assert.equal("temperature" in sent, false, "custom providers get the default temperature");
      seen = { url, auth: options.headers.Authorization, model: sent.model };
      return Response.json({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify({ name: "Test", ingredients: [] }) } }] });
    };
    const body = new FormData();
    body.append("image", new File([new Uint8Array([255, 216, 255, 0])], "test.jpg", { type: "image/jpeg" }));
    const result = await POST(new Request("http://localhost/api/analyze", { method: "POST", body }));
    assert.equal(result.status, 200);
    assert.deepEqual(seen, { url: "https://proxy.example.test/v1/chat/completions", auth: "Bearer proxy-key", model: "my-vision-model" });
  } finally {
    globalThis.fetch = originalFetch;
    for (const k of keys) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; }
  }
});

test("scanner keeps the word-for-word transcript and flags unreadable or missing lists", async () => {
  const keys = ["SCANNER_API_BASE", "SCANNER_API_KEY", "SCANNER_MODEL"];
  const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
  const originalFetch = globalThis.fetch;
  Object.assign(process.env, { SCANNER_API_BASE: "https://proxy.example.test/v1", SCANNER_API_KEY: "proxy-key", SCANNER_MODEL: "m" });
  const scan = async (reply) => {
    let sent;
    globalThis.fetch = async (url, options) => {
      sent = JSON.parse(options.body).messages[0].content;
      return Response.json({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(reply) } }] });
    };
    const body = new FormData();
    body.append("image", new File([new Uint8Array([255, 216, 255, 0])], "label.jpg", { type: "image/jpeg" }));
    body.append("tile", new File([new Uint8Array([1, 2, 3])], "tile.jpg", { type: "image/jpeg" }));
    const res = await POST(new Request("http://localhost/api/analyze", { method: "POST", body }));
    return { res, product: await res.json(), sent };
  };
  try {
    const aqua = [{ name: "Aqua", category: "HYDRATING", description: "", detail: "" }];
    const read = await scan({ name: "Test", ingredientsText: "Aqua, Sodium Laureth Sulfate, [unclear], Glycerin", ingredients: aqua });
    assert.equal(read.res.status, 200);
    assert.equal(read.sent.filter((c) => c.type === "image_url").length, 1, "only the label photo is sent; extra form fields are ignored");
    assert.equal("detail" in read.sent[1].image_url, false);
    assert.equal(read.product.ingredientsRaw, "Aqua, Sodium Laureth Sulfate, [unclear], Glycerin");
    assert.equal(read.product.lowConfidence, true, "unreadable words mark the result for review");

    const clean = await scan({ name: "Test", ingredientsText: "Aqua, Glycerin, Panthenol, Citric Acid, Parfum", ingredients: [...aqua, ...aqua, ...aqua, ...aqua, ...aqua] });
    assert.equal(clean.product.lowConfidence, false);

    const none = await scan({ name: "Test", ingredientsText: "", ingredients: [] });
    assert.equal(none.product.ingredientsRaw, "");
    assert.equal(none.product.lowConfidence, true, "no readable ingredient list is flagged");
  } finally {
    globalThis.fetch = originalFetch;
    for (const k of keys) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; }
  }
});
