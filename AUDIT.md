# Independent verification and audit

## Review target

The SDK inspector and test source are frozen at SDK commit
`ae4028fdae30588f7b96167660b808a4e28449f3`. The review tools and model are
in the commit containing this guide; record that exact checkout revision
as well. `audit/SDK-INPUTS.sha256` locks the inspector, fixture test source,
and dependency lockfile. Any intentional change to those files needs an
explicit digest update and a fresh review of scope.

Read [CLAWD PQ integration review](docs/CLAWD-PQ-INTEGRATION-REVIEW.md)
for the pinned external references and the boundary between the read-only
SDK inspector, mainnet commitment registry, Bunker Mode prototype, and
EdgeNet demo. Do not merge evidence across those components.

## Replay

1. Review the checkout in a disposable environment without keys, wallet
   access, production credentials, or funded accounts. Install the pinned
   Lean 4.36.0 x86-64 release using the archive URL and digest in the
   workflow. Verify the binary reports commit
   `611c117bfaf7b7ae1cfcf246ce6fba31e8f509e9`.
2. Run `LEAN_BIN=/absolute/path/to/lean bash audit/verify-sdk.sh`. It
   verifies the frozen inputs, runs Lean, and checks the axiom report.
3. On Node 22.16.0 and pnpm 10.12.1, run
   `pnpm install --frozen-lockfile --ignore-scripts`, then
   `pnpm exec vitest run packages/wallet-standard-pq/test/registry-review.test.ts`,
   `pnpm typecheck`, `pnpm test`, and `pnpm demo:build`. Only dependency
   setup needs network access. Keep the offline fixture tests separate
   from any live readback work.
4. Record the reviewer-controlled result: exact revisions, tools and
   versions, commands, input hashes, theorem/axiom output, test results,
   any divergences, and what was not run. A hosted CI pass is not an
   independent audit. Privately report sensitive findings as described
   in [SECURITY.md](SECURITY.md).

## What is proved

The Lean model accepts only when the caller reports finalized mainnet,
the supplied slot meets a minimum, the reported wire length is 120 bytes,
and the represented authority matches the request. It rejects a different
authority and never grants authorization. The kernel report lists
`propext` for the two metadata statements and no axioms for
`never_authorizes`.

The model treats these values as inputs. In particular it does not
authenticate RPC/finality or derive a PDA, implement the full parser,
verify TypeScript refinement, establish resistance of cryptographic
primitives, or prove correspondence with any deployed program. The
TypeScript fixtures are executable conformance tests, not a proof of
the JavaScript runtime or the deployed registry. For a separate
deployment audit, obtain fresh finalized program metadata and compare
an independently rebuilt executable against current on-chain bytes.
Assess Bunker Mode as a distinct prototype against its pinned trust model.

## Suggested GitHub settings

After the new audit check passes on a review PR, require its status and a
review before merging. Enable GitHub private vulnerability reporting and
verify it is available before advertising the channel. Neither repository
setting is changed by this PR. Commissioning or accepting an independent
audit is separate from publishing these documents.
