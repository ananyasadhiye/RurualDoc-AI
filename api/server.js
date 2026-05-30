// api/server.js
// Vercel serverless function adapter for TanStack Start.
//
// TanStack Start builds a Web-standard Fetch API handler at dist/server/server.js
// (exported as `default.fetch(request, env, ctx)`). Vercel's Node.js runtime
// uses a classic (req, res) IncomingMessage/ServerResponse interface instead.
// This file bridges the two without touching any application logic.
//
// Nothing in this file affects routing, SSR behavior, components, or business logic.

import { Readable } from "node:stream";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Resolve the TanStack Start SSR handler relative to this file.
// At runtime: api/server.js is at /var/task/api/server.js
//             dist/server/server.js is at /var/task/dist/server/server.js
const SERVER_ENTRY = path.resolve(__dirname, "../dist/server/server.js");

let cachedHandler;
async function getHandler() {
  if (!cachedHandler) {
    const mod = await import(SERVER_ENTRY);
    cachedHandler = mod.default ?? mod;
  }
  return cachedHandler;
}

// Convert a Node.js IncomingMessage to a Web API Request.
function toWebRequest(req) {
  const protocol = req.headers["x-forwarded-proto"] ?? "https";
  const host =
    req.headers["x-forwarded-host"] ?? req.headers["host"] ?? "localhost";
  const url = new URL(req.url, `${protocol}://${host}`);

  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      for (const v of value) headers.append(key, v);
    } else {
      headers.set(key, value);
    }
  }

  const hasBody = req.method !== "GET" && req.method !== "HEAD";

  return new Request(url.toString(), {
    method: req.method,
    headers,
    body: hasBody ? Readable.toWeb(req) : undefined,
    // duplex is required by the spec when body is a ReadableStream
    ...(hasBody ? { duplex: "half" } : {}),
  });
}

// Write a Web API Response back into a Node.js ServerResponse.
async function sendWebResponse(webResponse, res) {
  res.statusCode = webResponse.status;

  for (const [key, value] of webResponse.headers.entries()) {
    res.setHeader(key, value);
  }

  if (webResponse.body) {
    const reader = webResponse.body.getReader();
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        res.write(value);
      }
    } finally {
      reader.releaseLock();
    }
  }

  res.end();
}

// Vercel serverless handler — called for every request routed here by vercel.json.
export default async function handler(req, res) {
  try {
    const app = await getHandler();
    const webRequest = toWebRequest(req);
    const webResponse = await app.fetch(webRequest, process.env, {});
    await sendWebResponse(webResponse, res);
  } catch (err) {
    console.error("[ruraldoc-ai] serverless handler error:", err);
    res.statusCode = 500;
    res.setHeader("content-type", "text/html; charset=utf-8");
    res.end(
      `<!doctype html><html><body><h1>Server Error</h1><p>${
        process.env.NODE_ENV === "development"
          ? String(err)
          : "An unexpected error occurred."
      }</p></body></html>`
    );
  }
}
