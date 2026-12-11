import { describe, test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import express from "express";
import { rpcService } from "./server.js";

test("exports rpcService", () => {
  assert.strictEqual(typeof rpcService, "function");
});

describe("rpcService()", () => {
  test("has correct name", () => {
    assert.strictEqual(rpcService.name, "rpcService");
  });
  
  test("returns an Express handler function", () => {
    const handler = rpcService({ foo() {} });
    assert.strictEqual(typeof handler, "function");
  });
  
  test("calls the method with the args and sends its result", async () => {
    const calls = [];
    const handler = rpcService({
      greet(name, exclaim = false) {
        calls.push([name, exclaim]);
        const punctuation = exclaim ? "!" : ".";
        return { message: `Hello, ${name}${punctuation}` };
      },
    });
    
    const response = await request(handler).post("/").send({
      path: ["greet"],
      args: ["World", true],
    });
    
    const expected = {
      calls: [["World", true]],
      status: 200,
      type: "application/json",
      body: { message: "Hello, World!" },
    };
    const actual = {
      calls,
      status: response.status,
      type: response.type,
      body: response.body,
    };
    assert.deepStrictEqual(actual, expected);
  });
  
  test("handles RPCs at the path it's mounted at", async () => {
    const app = express();
    app.use("/rpc", rpcService({
      greetingService: {
        async greet(name) {
          return { message: `Hello, ${name}.` };
        },
      },
    }));
    
    const response = await request(app).post("/rpc").send({
      path: ["greetingService", "greet"],
      args: ["World"],
    });
    
    const expected = { status: 200, body: { message: "Hello, World." } };
    const actual = { status: response.status, body: response.body };
    assert.deepStrictEqual(actual, expected);
  });
  
  test("sends a 400 for a request with no body", async () => {
    const handler = rpcService({ foo() {} });
    const response = await request(handler).post("/");
    
    const expected = 400;
    const actual = response.status;
    assert.strictEqual(actual, expected);
  });
  
  test("sends a 400 for a body that isn't JSON", async () => {
    const handler = rpcService({ foo() {} });
    const response = await request(handler)
      .post("/")
      .set("Content-Type", "text/plain")
      .send("path=foo");
    
    const expected = 400;
    const actual = response.status;
    assert.strictEqual(actual, expected);
  });
  
  test("sends a 400 when args isn't an array", async () => {
    const handler = rpcService({ foo() {} });
    const response = await request(handler).post("/").send({
      path: ["foo"],
      args: "bar",
    });
    
    const expected = 400;
    const actual = response.status;
    assert.strictEqual(actual, expected);
  });
  
  test("sends a 404 when the path names no method", async () => {
    const handler = rpcService({ foo() {} });
    const response = await request(handler).post("/").send({
      path: ["bar"],
      args: [],
    });
    
    const expected = 404;
    const actual = response.status;
    assert.strictEqual(actual, expected);
  });
  
  test("sends a 400 when the method throws", async () => {
    const handler = rpcService({
      async fail() {
        throw new Error("nope");
      },
    });
    const response = await request(handler).post("/").send({
      path: ["fail"],
      args: [],
    });
    
    const expected = 400;
    const actual = response.status;
    assert.strictEqual(actual, expected);
  });
});
