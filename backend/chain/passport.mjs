import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  compileTransactionMessage, createNoopSigner, getBase64EncodedWireTransaction, getCompiledTransactionMessageEncoder,
  getPublicKeyFromAddress, getSignatureFromTransaction, getTransactionDecoder, verifySignature,
} from '@solana/kit';
import { SOLANA_ATTESTATION_SERVICE_PROGRAM_ADDRESS as program } from '@solana/attestation';
import { addresses } from './proof.mjs';
import { checkPassportAccounts, contribution, passportMessage } from './passport-message.mjs';
import fixture from './passport-fixture.json' with {type: 'json'};

// Club B's trust policy for this workshop: established independently of the supplied document.
const issuer = 'AzuimXukfSbF5Ye8Yj14jbMkwSBsEHdZ5vyKsRkujmXG';
const recipient = 'FiqLSssHePB7jY2WaSraPtPLWp8Px5DbARJcPXLqehw8';
const bytecodeDigest = 'afacc7215d6ab6759bcf5edb958a1ad1d9de7559d53ac807c6aa4775a1a5a357';
const replayedAccountDigest = 'fe3715600e453092475dd2528a6a2784340399e06536f3ef5f884d2204f1a761';

export function readPassport() {
  return structuredClone(fixture);
}

export async function verifyPassport(document = readPassport()) {
  assert.equal(document.network, 'simulation');
  assert.equal(document.program, program);
  assert.equal(document.programSha256, bytecodeDigest);
  assert.equal(document.issuer, issuer);
  assert.equal(document.recipient, recipient);
  assert.equal(document.rank, 55);
  assert.equal(document.contribution, contribution);
  const pointers = await addresses(issuer, recipient);
  assert.equal(document.address, pointers.proof);

  const tx = getTransactionDecoder().decode(Buffer.from(document.transaction, 'base64'));
  assert.equal(getBase64EncodedWireTransaction(tx), document.transaction);
  assert.deepEqual(Object.keys(tx.signatures), [issuer]);
  assert.equal(getSignatureFromTransaction(tx), document.signature);
  const valid = await verifySignature(await getPublicKeyFromAddress(issuer), tx.signatures[issuer], tx.messageBytes);
  assert(valid, 'Invalid issuer signature');
  const expected = compileTransactionMessage(await passportMessage(createNoopSigner(issuer), recipient));
  assert(Buffer.from(tx.messageBytes).equals(Buffer.from(getCompiledTransactionMessageEncoder().encode(expected))), 'Unexpected SAS instructions');

  const archived = document.accounts.map(({address, owner, bytes}) => [address, owner, bytes]);
  assert.equal(createHash('sha256').update(JSON.stringify(archived)).digest('hex'), replayedAccountDigest);
  checkPassportAccounts(document.accounts, {issuer, recipient, ...pointers});
}
