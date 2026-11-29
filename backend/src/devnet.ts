export async function verifyDevnet(personId: string, proofAddress: string, boundWallet: string): Promise<void> {
  const chain = await require('../chain/load.cjs').devnet() as {
    verify(personId: string, proofAddress: string, boundWallet: string): Promise<void>;
  };
  await chain.verify(personId, proofAddress, boundWallet);
}
