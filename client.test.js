import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { createService } from "./client.js";

test("exports createService", () => {
  assert.strictEqual(typeof createService, "function");
});

describe("createService()", () => {
  test("has correct name", () => {
    assert.strictEqual(createService.name, "createService");
  });
  
  test("throws a TypeError when callHandler isn't a function", () => {
    assert.throws(() => createService(), TypeError);
    assert.throws(() => createService({}), TypeError);
  });
  
  test("returns an object", () => {
    const service = createService(function noop() {});
    assert.strictEqual(typeof service, "object");
  });
  
  test("returns functions for nested properties", () => {
    const service = createService(function noop() {});
    const expected = ["function", "function", "function"];
    const actual = [
      typeof service.foo,
      typeof service.foo.bar,
      typeof service.foo.bar.baz,
    ];
    assert.deepStrictEqual(actual, expected);
  });
  
  test("passes the call's path and args to the handler", async () => {
    const calls = [];
    const service = createService(function recordCall(...args) {
      calls.push({ path: this.path, args });
    });
    
    await service.foo.bar({ name: "World" }, "!");
    
    const expected = [
      { path: ["foo", "bar"], args: [{ name: "World" }, "!"] },
    ];
    const actual = calls;
    assert.deepStrictEqual(actual, expected);
  });
  
  test("resolves to the handler's return value", async () => {
    const service = createService(function greet(details, punctuation) {
      return `Hello, ${details.name}${punctuation}`;
    });
    
    const expected = "Hello, World!";
    const actual = await service.foo.bar({ name: "World" }, "!");
    assert.strictEqual(actual, expected);
  });
});
