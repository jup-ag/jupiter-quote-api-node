import { isSignerRole, isWritableRole } from "@solana/kit";
import { describe, expect, it } from "vitest";
import { toKitInstruction } from "../example/utils/toKitInstruction";

const programId = "11111111111111111111111111111111";
const mint = "So11111111111111111111111111111111111111112";
const owner = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

describe("toKitInstruction", () => {
  it("preserves repeated accounts, their order, privileges and binary data", () => {
    const accounts = [
      { pubkey: mint, isSigner: false, isWritable: false },
      { pubkey: owner, isSigner: true, isWritable: false },
      { pubkey: mint, isSigner: false, isWritable: true },
      { pubkey: owner, isSigner: true, isWritable: true },
    ];
    const ix = toKitInstruction({ programId, accounts, data: "AP+A" });
    expect(ix.programAddress).toBe(programId);
    expect(ix.data).toEqual(Uint8Array.of(0, 255, 128));
    expect(
      ix.accounts?.map(({ address, role }) => ({
        pubkey: address,
        isSigner: isSignerRole(role),
        isWritable: isWritableRole(role),
      }))
    ).toEqual(accounts);
  });

  it("accepts empty data and no accounts", () => {
    const ix = toKitInstruction({ programId, accounts: [], data: "" });
    expect(ix.data).toEqual(new Uint8Array());
    expect(ix.accounts).toEqual([]);
  });

  it("rejects malformed addresses before transaction assembly", () => {
    const account = { pubkey: "invalid", isSigner: false, isWritable: false };
    expect(() => toKitInstruction({ programId, accounts: [account], data: "" })).toThrow();
    expect(() => toKitInstruction({ programId: "invalid", accounts: [], data: "" })).toThrow();
  });
});
