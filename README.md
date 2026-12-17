# Release verification sample

A dependency-free Node.js service for checking source, configuration and release recovery.

Run `npm run test:fast` for the HTTP behavior and `npm run test:full` for the complete source checks. Set `PROOF_CONFIGURATION` and `PROOF_SECRET`, then run `npm start`. `/healthz` returns the source version, configuration marker and a SHA-256 digest of the sample secret.

On main, Verify waits up to 90 minutes for the exact public version, configuration and secret digest in `serving-check.json`. It then waits six minutes after the first matching response before running the full source checks. Pull requests and the merge queue run the fast checks without waiting for deployment.

This revision keeps HTTP readiness healthy while deliberately failing the full source invariant. It uses configuration marker `two` so automatic recovery can be checked against the previous source, image and configuration.

## Isolated cutover preview (do not merge)

The `preview` label is only for a dedicated pull request. Never merge this
manifest into `main`. Web calls the private API on each `GET /witness`; the
response contains the two build markers and the private status. Both images
read the marker from `cutover/revision.cjs`, so change A to B in a second commit
only after A has settled in the same preview. A/A and B/B return 200; mixed
pairs return 502 with an internal 409. `/healthz` tests the local service only.
Record exact source and backend identities separately from these markers.
