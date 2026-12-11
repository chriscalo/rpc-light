# rpc-light

A lightweight RPC library for Node.js and the browser

## Installation

``` sh
npm install rpc-light
```

`rpc-light` needs Node.js 20.19 or later (on Node.js 22, 22.12 or later). Its
server is an Express 5 app, so mount it in an Express 5 app of your own (`npm
install express@5`).

`rpc-light` is an ES module. Load it with `import`, as in the examples below.
CommonJS code can load it with `require()` on those same Node.js versions:

``` js
const { rpcService } = require("rpc-light/server.js");
```

## Node.js RPC Server

The RPC server requires minimal setup. The `rpcService()` function accepts an
object of sync or async methods you want to expose to the client and returns an
`express` handler function. Compose this with your Express server and start it
to handle RPCs.

Example:

``` js
import { rpcService } from "rpc-light/server.js";
import express from "express";

const app = express();

// These are methods you want to expose to the client. This structure can have
// arbitrarily deep nesting.
const exposedMethods = {
  greetingService: {
    greet(name, exclaim = false) {
      const punctuation = exclaim ? "!" : ".";
      return { message: `Hello, ${name}${punctuation}` };
    },
  },
};

// Any path works, as long as the client sends its requests to the same one.
app.use("/rpc", rpcService(exposedMethods));

app.listen(8080);
```

It's now possible to invoke `greetingService.greet("World", true)` via a `POST`
request to the URL `/rpc` passing a JSON object with `path` and `args` keys:

```http
POST /rpc
Content-Type: application/json

{
  "path": ["greetingService", "greet"],
  "args": ["World", true]
}
```

Next, we'll use the included RPC client to do just this.

## Proxy-based RPC Client

The proxy-based RPC client is intended for use in the browser, but doesn't rely
on any browser-specific APIs. It has no embedded knowledge of the RPC server or
any of its methods and doesn't require type definitions of any kind such as
protocol buffers.

Instead, the client records the names of the properties you access, as a `path`
array, until you call one of them as a function. Then it calls a handler
function that you provide, which sends the call to the server however you like.

Example:

``` js
import { createService } from "rpc-light/client.js";

const service = createService(callHandler);

// Reaching a property only records its name. This call has `path` set to
// `["greetingService", "greet"]`.
const response = await service.greetingService.greet("World", true);
console.log(response); //=> { message: "Hello, World!" }

// Runs for every call on `service`, with the call's arguments. `this.path`
// holds the names of the properties accessed to reach the call.
async function callHandler(...args) {
  const payload = { path: this.path, args };
  const httpResponse = await fetch("/rpc", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!httpResponse.ok) {
    throw new Error(`RPC call failed with HTTP ${httpResponse.status}`);
  }
  // A method that returns nothing sends an empty body, which isn't valid JSON.
  const body = await httpResponse.text();
  return body ? JSON.parse(body) : undefined;
}
```

Every call returns a promise, since each one is a request to the server. The
handler can send the call any way you like, with `fetch()`, `axios`, or anything
else, to any path that you mounted `rpcService()` at.

## Credits

Inspired by [`wildcard-api`](https://www.npmjs.com/package/wildcard-api)

**Project tier:** owner-reviewed. See [Project Tiers][project-tiers].

**Repository rules:** agents never turn off, weaken or bypass this repository’s
rules or settings. Only the owner turns a rule off, by hand, as the escape
hatch.

[project-tiers]: https://chriscalo.github.io/dev-skills/skills/dev-workflow/project-tiers
