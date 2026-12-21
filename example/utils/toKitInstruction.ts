import {
  AccountRole,
  address,
  getBase64Encoder,
  type Instruction as KitInstruction,
} from "@solana/kit";
import type { AccountMeta, Instruction } from "@jup-ag/api";

function accountRole({ isSigner, isWritable }: AccountMeta): AccountRole {
  if (isSigner) {
    return isWritable ? AccountRole.WRITABLE_SIGNER : AccountRole.READONLY_SIGNER;
  }
  return isWritable ? AccountRole.WRITABLE : AccountRole.READONLY;
}

// Jupiter returns base58 addresses and base64 instruction data.
export function toKitInstruction(ix: Instruction): KitInstruction {
  return {
    programAddress: address(ix.programId),
    accounts: ix.accounts.map((account) => ({
      address: address(account.pubkey),
      role: accountRole(account),
    })),
    data: getBase64Encoder().encode(ix.data),
  };
}
