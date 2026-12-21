import { decodeBase58, encodeBase58, findProgramAddress } from "./pda.js";

/** CLAWD's 120-byte mainnet commitment registry, not the upstream 114-byte registry. */
export const CLAWD_PQ_REGISTRY_REVIEW = Object.freeze({
  programId: "4Qsunqiug2kSojoMWPPtnfShe7U3M3KiWmnBWPBrDkig",
  genesisHash: "5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d",
  recordedDeploymentSlot: 483099821n,
  revision: "clawd-pqkr-v1",
} as const);

/** Supply these from the trusted request, never from the account or signer envelope. */
export interface ClawdRegistryReviewRequest {
  readonly expectedAuthority: string;
  readonly minimumContextSlot: bigint;
}

/**
 * Metadata for a single finalized getAccountInfo response and the endpoint's
 * genesis hash. The transport is intentionally not provided by this module.
 */
export interface ClawdRegistrySnapshot {
  readonly genesisHash: string;
  readonly commitment: "finalized";
  readonly contextSlot: bigint;
  readonly account: null | {
    readonly address: string;
    readonly owner: string;
    readonly executable: boolean;
    readonly data: Uint8Array;
  };
}

export interface ClawdRegistryReview {
  readonly kind: "commitment-record-only";
  readonly programId: string;
  readonly recordAddress: string;
  readonly authority: string;
  readonly commitmentHex: string;
  readonly registrySchemeIds: readonly number[];
  readonly depositLamports: bigint;
  readonly registeredSlot: bigint;
  readonly updatedSlot: bigint;
  readonly finalizedContextSlot: bigint;
  /** Neither key inclusion nor a PQ signature is checked by this inspector. */
  readonly signatureVerified: null;
  readonly authorizationGranted: false;
}

const encoder = new TextEncoder();
const PDA_SEED = encoder.encode("pq-key-registry");
const RECORD_MAGIC = encoder.encode("CLWDPQKR");
const REGISTRY_V1_BYTES = 120;
const REGISTRY_V1_REVIEWED_SCHEMES = new Set([0x0001, 0x0010, 0x0011, 0x0020]);
const MAX_U64 = (1n << 64n) - 1n;

function isU64(value: unknown): value is bigint {
  return typeof value === "bigint" && value >= 0n && value <= MAX_U64;
}

function authorityBytes(address: string): Uint8Array {
  // Bound text before decoding and accept only canonical 32-byte Solana addresses.
  if (typeof address !== "string" || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address)) {
    throw new Error("Invalid expected registry authority");
  }
  const bytes = decodeBase58(address);
  if (bytes.length !== 32 || encodeBase58(bytes) !== address) {
    throw new Error("Invalid expected registry authority");
  }
  return bytes;
}

/**
 * Rejects mismatched or malformed snapshots, otherwise decodes public metadata.
 * This code does not authenticate the RPC, validate keys, or grant authorization.
 */
export function inspectClawdRegistrySnapshot(
  request: ClawdRegistryReviewRequest,
  snapshot: ClawdRegistrySnapshot,
): ClawdRegistryReview {
  const authority = authorityBytes(request.expectedAuthority);
  if (!isU64(request.minimumContextSlot)) {
    throw new Error("Expected a valid minimum context slot");
  }
  if (snapshot.genesisHash !== CLAWD_PQ_REGISTRY_REVIEW.genesisHash ||
      snapshot.commitment !== "finalized") {
    throw new Error("Expected a finalized Solana mainnet snapshot");
  }
  if (!isU64(snapshot.contextSlot) || snapshot.contextSlot < request.minimumContextSlot ||
      snapshot.contextSlot < CLAWD_PQ_REGISTRY_REVIEW.recordedDeploymentSlot) {
    throw new Error("Invalid or stale registry snapshot context slot");
  }

  const account = snapshot.account;
  if (account === null) throw new Error("No finalized registry record");
  const [address] = findProgramAddress(
    [PDA_SEED, authority],
    decodeBase58(CLAWD_PQ_REGISTRY_REVIEW.programId),
  );
  const recordAddress = encodeBase58(address);
  if (account.address !== recordAddress ||
      account.owner !== CLAWD_PQ_REGISTRY_REVIEW.programId ||
      account.executable !== false) {
    throw new Error("Registry record address, owner, or executable flag is invalid");
  }
  if (!(account.data instanceof Uint8Array) || account.data.byteLength !== REGISTRY_V1_BYTES) {
    throw new Error("Expected a 120-byte CLAWD registry account");
  }
  const data = new Uint8Array(account.data);
  if (!RECORD_MAGIC.every((byte, i) => byte === data[i]) || data[8] !== 1) {
    throw new Error("Unsupported CLAWD registry record format");
  }
  const keyCount = data[9]!;
  if (keyCount < 1 || keyCount > 8 || data.subarray(10, 16).some(Boolean) ||
      data.subarray(80 + 2 * keyCount, 96).some(Boolean)) {
    throw new Error("Noncanonical CLAWD registry record");
  }
  if (!authority.every((byte, i) => byte === data[16 + i])) {
    throw new Error("Registry record authority does not match the request");
  }

  const fields = new DataView(data.buffer);
  const registrySchemeIds: number[] = [];
  let previous = 0;
  for (let i = 0; i < keyCount; i++) {
    const scheme = fields.getUint16(80 + 2 * i, true);
    if (scheme <= previous || !REGISTRY_V1_REVIEWED_SCHEMES.has(scheme)) {
      throw new Error("Unsupported or noncanonical CLAWD registry schemes");
    }
    registrySchemeIds.push(scheme);
    previous = scheme;
  }
  const registeredSlot = fields.getBigUint64(104, true);
  const updatedSlot = fields.getBigUint64(112, true);
  if (registeredSlot > updatedSlot || updatedSlot > snapshot.contextSlot) {
    throw new Error("Registry record slots do not match the finalized context");
  }

  return Object.freeze({
    kind: "commitment-record-only",
    programId: CLAWD_PQ_REGISTRY_REVIEW.programId,
    recordAddress,
    authority: request.expectedAuthority,
    commitmentHex: Array.from(data.subarray(48, 80), n => n.toString(16).padStart(2, "0")).join(""),
    registrySchemeIds: Object.freeze(registrySchemeIds),
    depositLamports: fields.getBigUint64(96, true),
    registeredSlot,
    updatedSlot,
    finalizedContextSlot: snapshot.contextSlot,
    signatureVerified: null,
    authorizationGranted: false,
  });
}
