import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getBase58Decoder } from '@solana/kit';
import { readPassport, verifyPassport } from './passport.mjs';

test('portable passport verifies after a JSON round trip without network access', async () => {
  assert.equal(await verifyPassport(JSON.parse(JSON.stringify(readPassport()))), undefined);
});

for (const [field, change] of Object.entries({
  rank: proof => { proof.rank = 80; },
  network: proof => { proof.network = 'devnet'; },
  issuer: proof => { proof.issuer = proof.recipient; },
  recipient: proof => { proof.recipient = proof.issuer; },
  address: proof => { proof.address = proof.recipient; },
  contribution: proof => { proof.contribution = 'Different activity'; },
  account: proof => { proof.accounts[2].bytes = proof.accounts[1].bytes; },
  programSha256: proof => { proof.programSha256 = ''; },
  signature: proof => {
    const bytes = Buffer.from(proof.transaction, 'base64');
    bytes[1] ^= 1;
    proof.signature = getBase58Decoder().decode(bytes.subarray(1, 65));
    proof.transaction = bytes.toString('base64');
  },
  instruction: proof => {
    const bytes = Buffer.from(proof.transaction, 'base64');
    bytes[bytes.length - 2] ^= 1;
    proof.transaction = bytes.toString('base64');
  },
})) {
  test('rejects altered ' + field, async () => {
    const copy = readPassport();
    change(copy);
    await assert.rejects(verifyPassport(copy));
  });
}
