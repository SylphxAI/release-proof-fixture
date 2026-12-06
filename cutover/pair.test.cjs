const assert = require("node:assert/strict");
const { once } = require("node:events");
const { test } = require("node:test");
const { server } = require("./pair.cjs");

async function run(t, config) {
  const listener = server(config).listen(0, "127.0.0.1");
  await once(listener, "listening");
  t.after(() => new Promise(resolve => {
    listener.close(resolve);
    listener.closeAllConnections();
  }));
  return `http://127.0.0.1:${listener.address().port}`;
}

for (const web of ["A", "B"]) {
  for (const api of ["A", "B"]) {
    test(`web ${web} with api ${api}`, async t => {
      const upstream = await run(t, { role: "api", revision: api });
      const origin = await run(t, { role: "web", revision: web, upstream });
      assert.equal((await fetch(`${origin}/healthz`)).status, 200);
      assert.equal((await fetch(`${upstream}/witness`)).status, 404);
      const response = await fetch(`${origin}/witness`);
      assert.equal(response.status, web === api ? 200 : 502);
      assert.equal(response.headers.get("cache-control"), "no-store");
      assert.deepEqual(await response.json(), { web, api, internalStatus: web === api ? 200 : 409 });
    });
  }
}

test("web uses the compiled marker and refuses missing dependency", async t => {
  const origin = await run(t, { role: "web", upstream: "" });
  const response = await fetch(`${origin}/witness`);
  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), { web: require("./revision.cjs"), error: "dependency_unavailable" });
});
