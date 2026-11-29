import {
  appendTransactionMessageInstructions, createTransactionMessage, pipe,
  setTransactionMessageFeePayerSigner, setTransactionMessageLifetimeUsingBlockhash,
} from '@solana/kit';
import assert from 'node:assert/strict';
import { decodeCredential, decodeSchema, decodeAttestation, deserializeAttestationData } from '@solana/attestation';
import { addresses, checkClaim } from './proof.mjs';
import { issueInstructions } from './instructions.mjs';

export const contribution = 'Led a Solana workshop';

export function checkPassportAccounts(snapshots, expected) {
  const accounts = snapshots.map(({address, owner, bytes}) => ({
    exists: true, address, programAddress: owner, data: Uint8Array.from(Buffer.from(bytes, 'base64')),
  }));
  const credential = decodeCredential(accounts[0]);
  const schema = decodeSchema(accounts[1]);
  const proof = decodeAttestation(accounts[2]);
  const values = deserializeAttestationData(schema.data, proof.data.data);
  checkClaim({credential, schema, proof, values}, expected, BigInt(Math.floor(Date.now() / 1000)));
  assert.equal(values.contribution, contribution);
}

// The fixture uses disposable keys and a synthetic blockhash in an isolated bank.
export async function passportMessage(issuer, recipient) {
  const pointers = await addresses(issuer.address, recipient);
  const instructions = issueInstructions({issuer, recipient, ...pointers, accounts: [null, null, null], contribution});
  return pipe(
    createTransactionMessage({version: 0}),
    message => setTransactionMessageFeePayerSigner(issuer, message),
    message => setTransactionMessageLifetimeUsingBlockhash({blockhash: '11111111111111111111111111111111', lastValidBlockHeight: 0n}, message),
    message => appendTransactionMessageInstructions(instructions, message),
  );
}
