const test = require("ava");
const request = require("supertest");
const { rpcService } = require("./server.js");

test("exports a function", t => {
  t.is(typeof rpcService, "function");
});

test("calling rpcService returns an express handler function", t => {
  const handler = rpcService({
    foo() {},
  });
  t.is(typeof handler, "function");
});

test("handler calls method with args, returns result as JSON", async t => {
  t.plan(4);
  
  const methods = {
    greet(name, exclaim = false) {
      t.is(name, "World");
      const punctuation = exclaim ? "!": "."
      const message = `Hello, ${name}` + punctuation;
      return {
        message,
      };
    },
  };
  
  const handler = rpcService(methods);
  const res = await request(handler).post("/").send({
    path: ["greet"],
    args: ["World", true],
  });
  
  t.is(res.ok, true);
  t.is(res.type, "application/json");
  t.like(res.body, {
    message: "Hello, World!",
  });
});

test("mounted at a path as in the README, handles RPCs at that path", async t => {
  const express = require("express");
  const app = express();
  app.use("/rpc", rpcService({
    greetingService: {
      async greet(name) {
        return { message: `Hello, ${name}.` };
      },
    },
  }));
  
  const res = await request(app).post("/rpc").send({
    path: ["greetingService", "greet"],
    args: ["World"],
  });
  
  t.is(res.status, 200);
  t.deepEqual(res.body, { message: "Hello, World." });
});

test("a request with no JSON body gets a 400", async t => {
  const handler = rpcService({ foo() {} });
  
  const empty = await request(handler).post("/");
  t.is(empty.status, 400);
  
  const text = await request(handler)
    .post("/")
    .set("Content-Type", "text/plain")
    .send("path=foo");
  t.is(text.status, 400);
});

test("args that aren't an array get a 400", async t => {
  const handler = rpcService({ foo() {} });
  const res = await request(handler).post("/").send({
    path: ["foo"],
    args: "bar",
  });
  t.is(res.status, 400);
});

test("a path with no method falls through to a 404", async t => {
  const handler = rpcService({ foo() {} });
  const res = await request(handler).post("/").send({
    path: ["bar"],
    args: [],
  });
  t.is(res.status, 404);
});

test("a method that throws gets a 400", async t => {
  const handler = rpcService({
    async fail() {
      throw new Error("nope");
    },
  });
  const res = await request(handler).post("/").send({
    path: ["fail"],
    args: [],
  });
  t.is(res.status, 400);
});
