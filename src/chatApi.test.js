import test from "node:test";
import assert from "node:assert/strict";
import chatHandler, { getCasualReply } from "../api/chat.js";
import { localConversationReply } from "./assistantResponses.js";

function createResponse() {
  return {
    statusCode: 0,
    headers: {},
    body: "",
    destroyed: false,
    writableEnded: false,
    setHeader(name, value) { this.headers[name] = value; },
    write(chunk) { this.body += Buffer.from(chunk).toString("utf8"); return true; },
    end(chunk = "") {
      if (chunk) this.body += String(chunk);
      this.writableEnded = true;
    }
  };
}

test("chat API rejects non-POST requests", async () => {
  const response = createResponse();
  await chatHandler({ method: "GET", headers: {}, body: {} }, response);
  assert.equal(response.statusCode, 405);
  assert.equal(response.headers.Allow, "POST");
  assert.match(response.body, /Method not allowed/);
});

test("chat API requires a signed-in user before calling the model", async () => {
  const originalFetch = globalThis.fetch;
  const originalUrl = process.env.VITE_SUPABASE_URL;
  const originalKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  try {
    process.env.VITE_SUPABASE_URL = "https://opesora-test.supabase.co";
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY = "test-publishable-key";
    let calls = 0;
    globalThis.fetch = async () => { calls += 1; throw new Error("fetch must not run"); };
    const response = createResponse();
    await chatHandler({
      method: "POST",
      headers: { host: "opesora.vercel.app", origin: "https://opesora.vercel.app" },
      body: { messages: [{ role: "user", content: "Hello" }] }
    }, response);
    assert.equal(response.statusCode, 401);
    assert.equal(calls, 0);
    assert.match(response.body, /Sign in/);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalUrl === undefined) delete process.env.VITE_SUPABASE_URL; else process.env.VITE_SUPABASE_URL = originalUrl;
    if (originalKey === undefined) delete process.env.VITE_SUPABASE_PUBLISHABLE_KEY; else process.env.VITE_SUPABASE_PUBLISHABLE_KEY = originalKey;
  }
});

test("chat API verifies the session and streams a tool-enabled gateway response", async () => {
  const originalFetch = globalThis.fetch;
  const originalEnv = {
    url: process.env.VITE_SUPABASE_URL,
    key: process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    gateway: process.env.AI_GATEWAY_API_KEY,
    model: process.env.OPESORA_AI_MODEL
  };
  const calls = [];
  try {
    process.env.VITE_SUPABASE_URL = "https://opesora-test.supabase.co";
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY = "test-publishable-key";
    process.env.AI_GATEWAY_API_KEY = "test-gateway-token";
    delete process.env.OPESORA_AI_MODEL;

    globalThis.fetch = async (url, options) => {
      calls.push({ url: String(url), options });
      if (String(url).endsWith("/auth/v1/user")) {
        assert.equal(options.headers.Authorization, "Bearer test-user-token");
        assert.equal(options.headers.apikey, "test-publishable-key");
        return { ok: true, json: async () => ({ id: "user-123" }) };
      }
      assert.equal(String(url), "https://ai-gateway.vercel.sh/v1/chat/completions");
      const payload = JSON.parse(options.body);
      assert.equal(payload.model, "nvidia/nemotron-3.5-lightning-free");
      assert.equal(payload.stream, true);
      assert.ok(payload.tools.some((tool) => tool.function.name === "prepare_expense"));
      const expenseTool = payload.tools.find((tool) => tool.function.name === "prepare_expense");
      assert.deepEqual(expenseTool.function.parameters.properties.category.enum, ["Food", "Travel", "Study", "Shopping", "Other"]);
      assert.equal(payload.parallel_tool_calls, false);
      return {
        ok: true,
        body: new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode('data: {"choices":[{"delta":{"content":"Hello from Opesora"}}]}\n\n'));
            controller.enqueue(new TextEncoder().encode("data: [DONE]\n\n"));
            controller.close();
          }
        })
      };
    };

    const response = createResponse();
    await chatHandler({
      method: "POST",
      headers: {
        host: "opesora.vercel.app",
        origin: "https://opesora.vercel.app",
        authorization: "Bearer test-user-token"
      },
      body: { messages: [{ role: "user", content: "Explain UPI payment safety" }], context: "Public RBI excerpt" }
    }, response);

    assert.equal(response.statusCode, 200);
    assert.match(response.headers["Content-Type"], /text\/event-stream/);
    assert.match(response.body, /Hello from Opesora/);
    assert.equal(calls.length, 2);
  } finally {
    globalThis.fetch = originalFetch;
    for (const [key, value] of Object.entries({
      VITE_SUPABASE_URL: originalEnv.url,
      VITE_SUPABASE_PUBLISHABLE_KEY: originalEnv.key,
      AI_GATEWAY_API_KEY: originalEnv.gateway,
      OPESORA_AI_MODEL: originalEnv.model
    })) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  }
});


test("simple greetings receive a conversational reply without an AI Gateway call", async () => {
  assert.match(getCasualReply("hii"), /^Hey!/);
  assert.match(getCasualReply("HELLO!"), /^Hey!/);
  assert.match(getCasualReply("thanks"), /You're welcome/);
  assert.equal(getCasualReply("How much did I spend?"), "");
  const originalFetch = globalThis.fetch;
  const originalEnv = {
    url: process.env.VITE_SUPABASE_URL,
    key: process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    gateway: process.env.AI_GATEWAY_API_KEY
  };
  try {
    process.env.VITE_SUPABASE_URL = "https://opesora-test.supabase.co";
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY = "test-publishable-key";
    process.env.AI_GATEWAY_API_KEY = "test-gateway-token";
    let gatewayCalls = 0;
    globalThis.fetch = async (url) => {
      if (String(url).endsWith("/auth/v1/user")) {
        return { ok: true, json: async () => ({ id: "user-greeting" }) };
      }
      gatewayCalls += 1;
      throw new Error("Gateway must not be called for greetings");
    };
    const response = createResponse();
    await chatHandler({
      method: "POST",
      headers: {
        host: "opesora.vercel.app",
        origin: "https://opesora.vercel.app",
        authorization: "Bearer test-user-token"
      },
      body: { messages: [{ role: "user", content: "hii" }] }
    }, response);
    assert.equal(response.statusCode, 200);
    assert.match(response.headers["Content-Type"], /text\/event-stream/);
    assert.match(response.body, /Hey!/);
    assert.equal(gatewayCalls, 0);
  } finally {
    globalThis.fetch = originalFetch;
    for (const [key, value] of Object.entries({
      VITE_SUPABASE_URL: originalEnv.url,
      VITE_SUPABASE_PUBLISHABLE_KEY: originalEnv.key,
      AI_GATEWAY_API_KEY: originalEnv.gateway
    })) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  }
});

test("chat API explains provider verification without suggesting a paid Opesora upgrade", async () => {
  const originalFetch = globalThis.fetch;
  const originalEnv = {
    url: process.env.VITE_SUPABASE_URL,
    key: process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    gateway: process.env.AI_GATEWAY_API_KEY
  };
  try {
    process.env.VITE_SUPABASE_URL = "https://opesora-test.supabase.co";
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY = "test-publishable-key";
    process.env.AI_GATEWAY_API_KEY = "test-gateway-token";
    globalThis.fetch = async (url) => {
      if (String(url).endsWith("/auth/v1/user")) {
        return { ok: true, json: async () => ({ id: "user-provider-block" }) };
      }
      return {
        ok: false,
        status: 403,
        text: async () => JSON.stringify({
          error: { type: "customer_verification_required", message: "Add a credit card to use free AI Gateway credit." }
        })
      };
    };
    const response = createResponse();
    await chatHandler({
      method: "POST",
      headers: {
        host: "opesora.vercel.app",
        origin: "https://opesora.vercel.app",
        authorization: "Bearer test-user-token"
      },
      body: { messages: [{ role: "user", content: "Explain UPI collect requests" }] }
    }, response);
    assert.equal(response.statusCode, 503);
    assert.match(response.body, /provider requires account verification/);
    assert.match(response.body, /on-device mode/);
    assert.doesNotMatch(response.body, /add a credit card/i);
  } finally {
    globalThis.fetch = originalFetch;
    for (const [key, value] of Object.entries({
      VITE_SUPABASE_URL: originalEnv.url,
      VITE_SUPABASE_PUBLISHABLE_KEY: originalEnv.key,
      AI_GATEWAY_API_KEY: originalEnv.gateway
    })) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  }
});

test("UI greeting helper answers small talk locally without intercepting finance questions", () => {
  assert.match(localConversationReply("hii"), /^Hey!/);
  assert.match(localConversationReply("thanks"), /You're welcome/);
  assert.match(localConversationReply("who are you"), /Opesora/);
  assert.equal(localConversationReply("How much have I spent?"), null);
});
