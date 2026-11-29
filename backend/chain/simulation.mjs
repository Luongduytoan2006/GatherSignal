import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { generateKeyPairSigner, getBase58Decoder, getBase64EncodedWireTransaction, getSignatureFromTransaction, signTransactionMessageWithSigners } from '@solana/kit';
import { SOLANA_ATTESTATION_SERVICE_PROGRAM_ADDRESS as program } from '@solana/attestation';
import { addresses, rpc } from './proof.mjs';
import { checkPassportAccounts, contribution, passportMessage } from './passport-message.mjs';

async function readAccount(key) {
  const {value} = await rpc.getAccountInfo(key, {encoding: 'base64'}).send({abortSignal: AbortSignal.timeout(15000)});
  assert(value, 'Missing devnet program account');
  return Buffer.from(value.data[0], 'base64');
}

async function readProgram() {
  if (process.env.GS_SIM_ELF) return readFile(process.env.GS_SIM_ELF);
  const loader = await readAccount(program);
  assert.equal(loader.readUInt32LE(), 2);
  const bytecode = await readAccount(getBase58Decoder().decode(loader.subarray(4, 36)));
  assert.equal(bytecode.readUInt32LE(), 3);
  return bytecode.subarray(45);
}

async function issue() {
  const issuer = await generateKeyPairSigner();
  const recipient = (await generateKeyPairSigner()).address;
  const pointers = await addresses(issuer.address, recipient);
  const transaction = await signTransactionMessageWithSigners(await passportMessage(issuer, recipient));
  return {
    network: 'simulation', issuer: issuer.address, recipient, address: pointers.proof, program,
    contribution, rank: 55, signature: getSignatureFromTransaction(transaction),
    transaction: getBase64EncodedWireTransaction(transaction),
  };
}

const [operation, receiptFile] = process.argv.slice(2);
assert(!operation || (['--export', '--replay'].includes(operation) && receiptFile), 'Use --export NEW.json or --replay EXISTING.json');
const replay = operation === '--replay';
const receipt = replay ? JSON.parse(await readFile(receiptFile, 'utf8')) : await issue();
const pointers = await addresses(receipt.issuer, receipt.recipient);
const elf = await readProgram();
const programSha256 = createHash('sha256').update(elf).digest('hex');
if (replay) assert.equal(programSha256, receipt.programSha256, 'Different SAS program bytecode');
const input = JSON.stringify({program, payer: receipt.issuer, elf: elf.toString('base64'), tx: receipt.transaction,
  addresses: [pointers.credential, pointers.schema, pointers.proof]});
const runner = spawnSync(process.env.GS_SIM_PYTHON || 'python', [fileURLToPath(new URL('./simulate.py', import.meta.url))], {input, encoding: 'utf8', timeout: 30000});
if (runner.error || runner.status !== 0) throw Error(runner.error?.message || runner.stderr);
const accounts = JSON.parse(runner.stdout);
checkPassportAccounts(accounts, {issuer: receipt.issuer, recipient: receipt.recipient, ...pointers});
if (replay) assert.deepEqual(accounts, receipt.accounts);
if (operation === '--export') {
  await writeFile(receiptFile, JSON.stringify({...receipt, programSha256, accounts}, null, 2) + '\n', {flag: 'wx'});
}
console.log('PASS LiteSVM executed SAS instructions. Attestation:', receipt.address);
console.log('Issuer:', receipt.issuer, 'Recipient:', receipt.recipient);
console.log('SAS bytecode SHA256:', programSha256);
