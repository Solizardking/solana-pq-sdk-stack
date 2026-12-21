import { describe, expect, it } from "vitest";
import {
  CLAWD_PQ_REGISTRY_REVIEW,
  inspectClawdRegistrySnapshot,
  type ClawdRegistrySnapshot,
} from "../src/registryReview.js";

const authority = "1thX6LZfHDZZKUs92febYZhYRcXddmzfzF2NvTkPNE";
// Independent check: public lean-solana-client PDA calculator at 01de75c4,
// for authority bytes 0..31, expected bump 252. No keypair or account was created.
const recordPda = "HCEJPsUyo5sGipni3DQw32gJ5P6tSFQoWizMHGD1fk29";
const request = { expectedAuthority: authority, minimumContextSlot: 483101000n };

function fixture() {
  const data = new Uint8Array(120);
  data.set(new TextEncoder().encode("CLWDPQKR"));
  data[8] = 1;
  data[9] = 3;
  data.set(Uint8Array.from({ length: 32 }, (_, i) => i), 16);
  data.fill(0xad, 48, 80);
  const view = new DataView(data.buffer);
  [0x0001, 0x0010, 0x0020].forEach((scheme, i) => view.setUint16(80 + i * 2, scheme, true));
  view.setBigUint64(96, 9007199254740993n, true); // synthetic u64 above Number.MAX_SAFE_INTEGER
  view.setBigUint64(104, 483100001n, true);
  view.setBigUint64(112, 483100002n, true);
  return {
    genesisHash: CLAWD_PQ_REGISTRY_REVIEW.genesisHash,
    commitment: "finalized",
    contextSlot: 483101100n,
    account: {
      address: recordPda,
      owner: CLAWD_PQ_REGISTRY_REVIEW.programId,
      executable: false,
      data,
    },
  } satisfies ClawdRegistrySnapshot;
}

describe("CLAWD registry review (offline account metadata only)", () => {
  it("binds the reviewed program, authority, canonical PDA, and mainnet genesis", () => {
    const snapshot = fixture();
    const result = inspectClawdRegistrySnapshot(request, snapshot);
    expect(result).toEqual({
      kind: "commitment-record-only",
      programId: "4Qsunqiug2kSojoMWPPtnfShe7U3M3KiWmnBWPBrDkig",
      recordAddress: recordPda,
      authority,
      commitmentHex: "ad".repeat(32),
      registrySchemeIds: [0x0001, 0x0010, 0x0020],
      depositLamports: 9007199254740993n,
      registeredSlot: 483100001n,
      updatedSlot: 483100002n,
      finalizedContextSlot: 483101100n,
      signatureVerified: null,
      authorizationGranted: false,
    });
    snapshot.account.data.fill(0);
    expect(result.commitmentHex).toBe("ad".repeat(32));
    expect(Object.isFrozen(result.registrySchemeIds)).toBe(true);
  });

  it("rejects invalid authority text and caller context floor", () => {
    expect(() => inspectClawdRegistrySnapshot({ ...request, expectedAuthority: "0".repeat(44) }, fixture())).toThrow(/authority/);
    expect(() => inspectClawdRegistrySnapshot({ ...request, expectedAuthority: "2".repeat(32) }, fixture())).toThrow(/authority/);
    expect(() => inspectClawdRegistrySnapshot({ ...request, minimumContextSlot: -1n }, fixture())).toThrow(/minimum/);
  });

  it("rejects non-mainnet or non-finalized snapshots and stale context", () => {
    expect(() => inspectClawdRegistrySnapshot(request, {
      ...fixture(), genesisHash: "wnK3YuJPu95kQmNkCsSNZVphQBANPDxqXVrwBQndFWk",
    })).toThrow(/mainnet/);
    expect(() => inspectClawdRegistrySnapshot(request, {
      ...fixture(), commitment: "confirmed",
    } as unknown as ClawdRegistrySnapshot)).toThrow(/finalized/);
    expect(() => inspectClawdRegistrySnapshot(request, { ...fixture(), contextSlot: 483100900n })).toThrow(/stale/);
    expect(() => inspectClawdRegistrySnapshot(request, { ...fixture(), contextSlot: 1n << 64n })).toThrow(/context/);
  });

  it("rejects missing records, other program owners, unbound addresses, and executable accounts", () => {
    expect(() => inspectClawdRegistrySnapshot(request, { ...fixture(), account: null })).toThrow(/No finalized/);
    for (const bad of [{ owner: authority }, { address: authority }, { executable: true }]) {
      const snapshot = fixture();
      expect(() => inspectClawdRegistrySnapshot(request, {
        ...snapshot, account: { ...snapshot.account, ...bad },
      })).toThrow(/address, owner, or executable flag/);
    }
  });

  it.each([114, 119, 121])("rejects a foreign or malformed %i-byte layout", length => {
    const snapshot = fixture();
    snapshot.account.data = new Uint8Array(length);
    expect(() => inspectClawdRegistrySnapshot(request, snapshot)).toThrow(/120-byte/);
  });

  it.each([
    [0, 0, /format/],
    [8, 2, /format/],
    [9, 0, /Noncanonical/],
    [9, 9, /Noncanonical/],
    [10, 1, /Noncanonical/],
    [16, 1, /authority/],
    [86, 1, /Noncanonical/],
  ] as const)("rejects malformed byte %i", (offset, value, error) => {
    const snapshot = fixture();
    snapshot.account.data[offset] = value;
    expect(() => inspectClawdRegistrySnapshot(request, snapshot)).toThrow(error);
  });

  it.each([
    [0, 0x0002], // reserved CLAWD ID
    [0, 0x0101], // upstream Solana v1 ML-DSA-44
    [0, 0x0000],
    [1, 0x0001], // duplicate
    [2, 0x0001], // out of order
    [2, 0x0102], // Bunker export ML-DSA-65 from another namespace
  ])("rejects scheme slot %i with value %i", (index, scheme) => {
    const snapshot = fixture();
    const view = new DataView(snapshot.account.data.buffer);
    view.setUint16(80 + 2 * index!, scheme!, true);
    expect(() => inspectClawdRegistrySnapshot(request, snapshot)).toThrow(/schemes/);
  });

  it("rejects slot ordering that cannot match the supplied context", () => {
    const snapshot = fixture();
    const view = new DataView(snapshot.account.data.buffer);
    view.setBigUint64(112, 483100000n, true);
    expect(() => inspectClawdRegistrySnapshot(request, snapshot)).toThrow(/slots/);
    view.setBigUint64(112, snapshot.contextSlot + 1n, true);
    expect(() => inspectClawdRegistrySnapshot(request, snapshot)).toThrow(/slots/);
  });
});
