import express from "express";
import bodyParser from "body-parser";
import R from "ramda";

// Open questions: should `path` go in the URL instead of the body? Should the
// service answer OPTIONS requests at its root? Should it accept only POST?
export function rpcService(exposedMethods) {
  const service = express();
  
  service.use(bodyParser.json());
  
  service.use(async function rpcHandler(req, res, next) {
    // body-parser 2, the version Express 5 uses, leaves `req.body` undefined
    // when the request has no JSON body; body-parser 1 set it to `{}`.
    const { path, args } = req.body ?? {};
    
    if (!ArrayOfStringsSchema.test(path)) {
      console.log("failed ArrayOfStringsSchema");
      next(new TypeError("path parameter must be an array of strings"));
      return;
    }
    
    if (!Array.isArray(args)) {
      console.log("failed Array.isArray");
      next(new TypeError("args parameter must be an array"));
      return;
    }
    
    const thisArg = R.path(path.slice(0, -1), exposedMethods);
    const method = R.path(path, exposedMethods);
    
    if (typeof method !== "function") {
      next();
      return;
    }
    
    try {
      res.json(await method.apply(thisArg, args));
    } catch (error) {
      next(error);
    }
  });
  
  service.use(function errorHandler(err, req, res, next) {
    console.log(err);
    res.status(400).json({
      error: err,
    });
  });
  
  return service;
}

const ArrayOfStringsSchema = {
  test(value) {
    if (!Array.isArray(value)) {
      return false;
    }
    
    if (!value.every(isString)) {
      return false;
    }
    
    return true;
  },
};

function isString(value) {
  return typeof value === "string";
}
