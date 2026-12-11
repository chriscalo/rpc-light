/**
 * Proxy-based RPC client. Intended for use in the browser, but doesn't rely on
 * any browser-specific APIs.
 * 
 * Has no embedded knowledge of the RPC server or any of its methods. Instead,
 * this proxy-based RPC client tracks the names of properties accessed as a
 * `path` variable until a function call is invoked, at which point it delegates
 * to a handler function that you provide.
 * 
 * When an RPC call is issued, the RpcProxyHandler instance is set as `this` in
 * the `callHandler` function and all arguments are passed as function
 * parameters.
 * 
 * Usage example:
 * 
 * const rpc = createService(handler);
 * const response = await rpc.accounts.update(1234, { name: "Foo" });
 * 
 * // One way to send the call; the handler can use any transport.
 * async function handler(...args) {
 *   // args === [ 1234, { name: "Foo" } ]
 *   // this.path === [ "accounts", "update" ]
 *   const payload = { path: this.path, args };
 *   const response = await fetch("/rpc", {
 *     method: "POST",
 *     headers: { "Content-Type": "application/json" },
 *     body: JSON.stringify(payload),
 *   });
 *   if (!response.ok) {
 *     throw new Error(`RPC call failed with HTTP ${response.status}`);
 *   }
 *   // A method that returns nothing sends an empty body, which isn't valid
 *   // JSON.
 *   const body = await response.text();
 *   return body ? JSON.parse(body) : undefined;
 * }
 */

/**
 * Creates an RPC service.
 * 
 * @param callHandler Handler for each RPC call
 * @throws {TypeError} When `callHandler` isn't a function
 * @returns A proxy that records the properties accessed on it and calls
 *   `callHandler` when one of them is called as a function
 */
export function createService(callHandler) {
  if (typeof callHandler !== "function") {
    throw new TypeError("callHandler must be a function");
  }
  const handler = new RpcProxyHandler(callHandler);
  return new Proxy({}, handler);
};

/**
 * Class that serves as a Proxy handler for an RPC service. The purpose of this
 * class is to track the sequence of properties accessed to build an ordered
 * `path` until a function call is invoked, at which point the class delegates
 * to the user-provided `callHandler` passed to the constructor.
 */
class RpcProxyHandler {
  
  /**
   * Creates a new instance of an RpcProxyHandler.
   * 
   * @param callHandler Function called when an RPC is invoked
   * @param path Array of properties accessed up to this point
   */
  constructor(callHandler, path = []) {
    this.callHandler = callHandler;
    this.path = path;
  }
  
  /**
   * Called each time a property is accessed. Returns a new proxied function
   * that contains the full path of properties accessed up to this point and is
   * ready to call to issue an RPC.
   * 
   * @param target The proxy target
   * @param prop The name of the accessed property
   * @param receiver The proxy whose property was accessed
   * @returns A proxied function that is ready to call to issue an RPC
   */
  get(target, prop, receiver) {
    const path = [...this.path, prop];
    const handler = new RpcProxyHandler(this.callHandler, path);
    return new Proxy(async function noop() {}, handler);
  }
  
  /**
   * Called for every RPC function call. Delegates to the `callHandler` passed
   * to `createService()` when the service was created.
   */
  async apply(target, thisArg, args) {
    return await this.callHandler.apply(this, args);
  }
  
}
