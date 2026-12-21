# CLAWD PQ integration: independent review packet

**Status: review candidate, not an independent audit or a production integration.** This fork adds an opt-in, offline TypeScript inspector for CLAWD registry record metadata. Bunker Mode is a pinned external reference, not vendored or enabled. Nothing here signs, submits or changes a transaction, accesses a wallet, or protects funds. Existing Wallet Standard, SIWS, Anchor and browser-demo behavior is unchanged.

## Keep the boundaries separate

| Component | Reviewed scope | Not established |
|---|---|---|
| **CLAWD PQ Key Registry (Solana mainnet)** | Program [`4Qsunqiug2kSojoMWPPtnfShe7U3M3KiWmnBWPBrDkig`](https://explorer.solana.com/address/4Qsunqiug2kSojoMWPPtnfShe7U3M3KiWmnBWPBrDkig). The [recorded deployment transaction](https://explorer.solana.com/tx/5DthR7BViRv4xuowUHmWNF2eck1cmBXs9HfV8hiFaBdwG9USS2C8MW5fk7P2eFnw2qYr7gqs55E39L1VFg5x4rgg) is at slot `483099821`. Stores a public-key commitment for an Ed25519 authority. Register, Replace and Remove are registry operations, not custody. | No fresh RPC deployment check, exact deployed-binary correspondence, PQ signature verification, or authorization claim. The recorded deployment is not evidence about the program's current state. |
| **Bunker Mode vault prototype** | [Pinned Bunker Mode trust model](https://github.com/Solizardking/bunker-mode/blob/323067a54389c5009a6b0805c9bc0228d0184648/README.md#trust-model-read-this-first): three heterogeneous signature slots (ML-DSA-65, draft FN-DSA-512, SLH-DSA-SHA2-128s) and an Ed25519 attester quorum. The vault can check FN-DSA through a configured verifier; the other two schemes are checked off chain. | No code or binary dependency, powered custody, third-party assurance, independent-device guarantee, or deployment established by this packet. |
| **Bunker Mode EdgeNet co-signing demo** | [Pinned separate demo](https://github.com/Solizardking/bunker-mode/blob/323067a54389c5009a6b0805c9bc0228d0184648/docs/EDGENET-COSIGN.md): 2-of-2 native ML-DSA-44 TxV2 demonstration for test SOL. | Not the 3-of-3 vault, not a registry flow, and not run by this change. |
| **Upstream Solana PQ Key Registry v1** | [Pinned upstream protocol](https://github.com/solana-program/pq-key-registry/blob/a1fb25a305e828acde95acdd8f8425756772489f/docs/PROTOCOL.md). Bunker Mode's [public export reference](https://github.com/Solizardking/bunker-mode/blob/323067a54389c5009a6b0805c9bc0228d0184648/crates/bunker-core/src/registry.rs) targets this root format. | Not CLAWD's 120-byte registry, not a TxV2 signature namespace and not a substitute for Bunker threshold enforcement. |

A CLAWD PDA uses `["pq-key-registry", authority]` under the pinned CLAWD program. Its 120-byte record uses the `CLWDPQKR` discriminator. The upstream Solana v1 PDA uses `["registry", wallet]` and a different 114-byte layout. Their domain tags, root construction, and scheme IDs also differ. For example, ML-DSA-44 is `0x0020` in the reviewed CLAWD profile, `0x0101` in upstream Solana registry v1, and `0x01` on the TxV2 wire. Never copy a root, key-slot identifier, or signature context from one format to another. This inspector rejects schemes outside the pinned CLAWD profile; it does not infer support for a complete Bunker keyset or try to translate it. Bunker's FN-DSA draft verification and upstream Falcon round-3 signing are not presumed compatible.

## Opt-in review seam

Import `inspectClawdRegistrySnapshot` from `@solana/wallet-standard-pq/registry-review`. Keep it out of signing and transaction paths.

- Pass the expected public authority and a minimum context slot supplied by **trusted application state**, plus account bytes and matching contextual metadata from a single finalized mainnet read. The caller, not the account data, supplies the requested account address and finality. The inspector checks the pinned genesis, canonical record address, owner, non-executable flag, exact format, expected authority, canonical reviewed schemes and slot ordering.
- Missing, malformed, mismatched or stale inputs fail closed. A result only describes a record; `signatureVerified` is `null` and `authorizationGranted` is `false`. No key inclusion proof or PQ signature is checked. The stored lamport field is not an account balance or a spendable amount.
- This helper never calls RPC and cannot authenticate a caller-supplied snapshot. For any live use, the host must trust and select the mainnet RPC endpoint, obtain that endpoint's genesis and finalized account response, and set a freshness floor. A snapshot can be stale after rotation or removal even when it passes local validation. A registry record is not proof of control over a key or permission to act.
- Existing [public, read-only lookup documentation](https://github.com/Solizardking/lean-solana-client/blob/01de75c4e38da754983e1436c971552eda28b238/demo/PQ-INTENT.md) ties the 4Qsun program to this interface. The [public record-format specification](https://github.com/Solizardking/clawd-chain-sdk/blob/c37e930fdb9b201272bdf33d44bcc6b19818c0f1/clawd-pq-key-registry-program/SPEC.md) documents the layout separately; its source pin is not evidence that it built the recorded 4Qsun deployment.

## Reproduce and review

From this branch, use the existing locked dependencies and run:

```sh
pnpm install --frozen-lockfile
pnpm exec vitest run packages/wallet-standard-pq/test/registry-review.test.ts
pnpm typecheck
pnpm demo:build
pnpm test
```

The suite uses only synthetic account bytes and public addresses, with a fixed expected PDA derived independently of this TypeScript helper using the pinned public reader. It checks record/context binding, canonical layout, wrong namespaces, and exact unsigned 64-bit handling. It uses no RPC, signatures, wallets or funded accounts. Do not fund or register a fixture address.

Before any follow-up:
1. **Deployment evidence:** An independent reviewer should obtain fresh finalized read-only evidence for the exact program, record the current ProgramData and upgrade status, and establish source-to-executable correspondence separately. Do not transfer a receipt from a prior program ID.
2. **Separate review results:** Record the branch commit, dependency lock, commands, and what actually passed. Keep interface conformance, on-chain program provenance, and any independent custody review separate.
3. **No use as authorization:** Keep registry and Bunker facts in separate application schemas and do not surface them as a signer, wallet provider, custody or authorization success. Any future signature/intent integration needs a separately reviewed protocol and lifecycle, including expiry, rotation and replay handling.
4. **Licensing boundary:** Bunker Mode is linked for review under its [pinned CSL-1.0 license notice](https://github.com/Solizardking/bunker-mode/blob/323067a54389c5009a6b0805c9bc0228d0184648/LICENSE). This change copies no Bunker source, binaries, test vectors, or key files and grants no rights to redistribute or put the prototype into production.
