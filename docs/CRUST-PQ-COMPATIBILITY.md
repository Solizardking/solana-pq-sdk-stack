# Crust × PQ SDK interoperability roadmap

This is a defensive, offline research bridge between the existing TypeScript SDK, [Crust](https://github.com/Solizardking/Crust), [PQ verifier](https://github.com/Solizardking/pQ-verifier) and existing [CLAWD PQ integration review](CLAWD-PQ-INTEGRATION-REVIEW.md). The SDK advertises TxV2 and typed-signature support; its historical benchmark is not proof of a current network conformance run. Preserve upstream credits and existing custody boundaries.

## Integration milestones
1. Record immutable SDK, compiler, protocol reference and toolchain pins; separate historical and fresh results. Review the Dec 21 registry update against official published requirements before changing any compatibility claims.
2. Establish a shared offline public metadata/evidence schema: version, scheme label, canonical byte length, fixture/source hashes, statement identifier, tool version and evidence scope. Never export keys, wallet secrets, or private records.
3. Build read-only Studio/IDL evidence display using the [Crust IDL research](https://github.com/Solizardking/Crust/issues/899). Display separately source-level checks, compiled-byte checks and protocol interoperability; unsupported formats remain unsupported.
4. Use benign, fixed public format fixtures and existing published cryptographic known-answer tests for independent conformance. Report parsing or encoding agreement separately from ML-DSA verification correctness and network support. No key handling changes, signature generation feature, live authorization, transactions or deployment in this research.
5. Add a browser workbench evidence tab showing fixture provenance, model scope, supported network and version labels. Do not imply that the SDK is officially endorsed or audited.

## Existing bounty lanes (do not duplicate or activate automatically)
- Crust #251: independently rebuild PQ verifier artifacts; record separate network targets and pinned proof scope.
- Crust #399: PQ research review; check exact existing issue terms before assignment.
- Crust #339: SHRINCS model research, distinct from ML-DSA-44 transport.
- Crust #899: IDL interoperability, suitable for evidence metadata, not new signature semantics.

Check the canonical bounty ledger before requesting activation and preserve original conditions. No new reward or fund movement is authorized by this proposal.

## Acceptance
Independent review of immutable pins and metadata, bounded test records, evidence scope, version compatibility, and documentation. No live protocol testing or exploit reproduction. A successful build alone is not a whole-system security audit or a claim of mainnet PQ readiness.
