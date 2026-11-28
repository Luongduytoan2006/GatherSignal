// CommonJS Nest build uses Node 24's native ESM interop for the Solana SDK.
import { join } from 'node:path';

export async function verifyDevnet(personId: string, proofAddress: string, boundWallet: string): Promise<void> {
  const chain = require(join(__dirname, '../chain/proof.mjs')) as {
    verify(personId: string, proofAddress: string, boundWallet: string): Promise<void>;
  };
  await chain.verify(personId, proofAddress, boundWallet);
}
