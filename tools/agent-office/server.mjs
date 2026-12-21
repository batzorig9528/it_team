import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { monitor } from "./activity.mjs";
import { root, listRuns } from "./team.mjs";

const assets = new Map([
  ["/icon.svg", ["icon.svg", "image/svg+xml"]],
  ["/studio.js", ["studio.js", "text/javascript"]],
  ["/tasks.js", ["tasks.js", "text/javascript"]],
  ["/three.js", ["../../../node_modules/three/build/three.module.min.js", "text/javascript"]],
  ["/three.core.min.js", ["../../../node_modules/three/build/three.core.min.js", "text/javascript"]],
  ["/rounded.js", ["../../../node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js", "text/javascript"]],
  ["/", ["index.html", "text/html"]],
  ["/office.css", ["office.css", "text/css"]],
  ["/office.js", ["office.js", "text/javascript"]],
  ["/room.js", ["room.js", "text/javascript"]],
]);

export function dashboard(snapshot = monitor(process.env.OFFICE_PROJECT || process.cwd()), runs = listRuns) {
  let cache,
    updated = 0;
  return createServer((req, res) => {
    const send = (status, body, type = "text/plain") => {
      res.writeHead(status, {
        "Content-Type": type + "; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy":
          "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
        "Cross-Origin-Resource-Policy": "same-origin",
      });
      res.end(body);
    };
    const port = req.socket.localPort;
    if (
      !["127.0.0.1:" + port, "localhost:" + port].includes(req.headers.host) ||
      (req.headers.origin &&
        req.headers.origin !== "http://" + req.headers.host) ||
      ["cross-site", "same-site"].includes(req.headers["sec-fetch-site"])
    )
      return send(403, "Forbidden");
    if (req.method !== "GET") return send(405, "Method not allowed");
    try {
      if (req.url === "/health")
        return send(200, '{"ok":true}', "application/json");
      if (req.url === "/api/state") {
        const now = Date.now();
        if (now - updated > 1200) {
          const { events, errors, latest } = snapshot(now);
          const tasks = runs();
          cache = JSON.stringify({
            project: process.env.OFFICE_LABEL || "",
            latest,
            errors,
            runs: tasks.map(({ events, ...task }) => task),
            events: events
              .concat(tasks.flatMap((t) => t.events))
              .sort((a, b) => b.at - a.at)
              .slice(0, 100),
          });
          updated = now;
        }
        return send(200, cache, "application/json");
      }
      const asset = assets.get(req.url);
      if (!asset) return send(404, "Not found");
      const file = readFileSync(new URL("./public/" + asset[0], import.meta.url));
      // Resolve the bare Three.js import in the official geometry addon locally.
      return send(200, req.url==="/rounded.js" ? file.toString().replace("from 'three'", "from './three.js'") : file, asset[1]);
    } catch {
      return send(500, "Office unavailable");
    }
  });
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const port = Number(process.env.OFFICE_PORT || 18050);
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw Error("Invalid OFFICE_PORT");
  dashboard().listen(port, "127.0.0.1", () =>
    console.log("Agent Office · http://127.0.0.1:" + port),
  );
}
