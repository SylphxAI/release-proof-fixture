const { createServer } = require("node:http");
const buildRevision = require("./revision.cjs");

function server({ role, revision = buildRevision, upstream = process.env.API_INTERNAL_URL }) {
  if (!["api", "web"].includes(role)) throw new Error("Expected api or web role");
  if (!["A", "B"].includes(revision)) throw new Error("Expected revision A or B");
  function send(response, status, value) {
    response.writeHead(status, { "content-type": "application/json", "cache-control": "no-store" });
    response.end(JSON.stringify(value));
  }
  return createServer(async (request, response) => {
    if (request.method !== "GET") return send(response, 405, { error: "method_not_allowed" });
    if (request.url === "/healthz") return send(response, 200, { role, revision });
    if (role === "api" && ["/contract/A", "/contract/B"].includes(request.url)) {
      const matched = request.url === `/contract/${revision}`;
      return send(response, matched ? 200 : 409, { api: revision, matched });
    }
    if (role !== "web" || request.url !== "/witness") {
      return send(response, 404, { error: "not_found" });
    }
    try {
      const result = await fetch(new URL(`/contract/${revision}`, upstream), {
        redirect: "error",
        signal: AbortSignal.timeout(3000),
      });
      const pair = await result.json();
      const api = ["A", "B"].includes(pair.api) ? pair.api : null;
      const ok = result.status === 200 && pair.matched === true && api === revision;
      return send(response, ok ? 200 : 502, { web: revision, api, internalStatus: result.status });
    } catch {
      return send(response, 502, { web: revision, error: "dependency_unavailable" });
    }
  });
}

if (require.main === module) {
  const listener = server({ role: process.argv[2] });
  listener.listen(Number(process.env.PORT || 8080), "0.0.0.0");
  process.once("SIGTERM", () => listener.close());
}

module.exports = { server };
