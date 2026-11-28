import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { generateKeyPairSigner, getBase58Decoder, getBase64EncodedWireTransaction, setTransactionMessageLifetimeUsingBlockhash, pipe, createTransactionMessage, setTransactionMessageFeePayerSigner, appendTransactionMessageInstructions, signTransactionMessageWithSigners } from '@solana/kit';
import { SOLANA_ATTESTATION_SERVICE_PROGRAM_ADDRESS as program,decodeCredential,decodeSchema,decodeAttestation,deserializeAttestationData } from '@solana/attestation';
import { addresses,checkClaim,rpc } from './proof.mjs';
import { issueInstructions } from './instructions.mjs';

// Fetch public executable bytes from devnet; all writes occur inside the in-memory VM.
async function data(key){
  const {value}=await rpc.getAccountInfo(key,{encoding:'base64'}).send({abortSignal:AbortSignal.timeout(15000)});
  assert(value,'Missing devnet program account');
  return Buffer.from(value.data[0],'base64');
}
const loader=await data(program);
assert.equal(loader.readUInt32LE(),2);
const bytecode=await data(getBase58Decoder().decode(loader.subarray(4,36)));
assert.equal(bytecode.readUInt32LE(),3);

const issuer=await generateKeyPairSigner();
const recipient=(await generateKeyPairSigner()).address;

const pointers=await addresses(issuer.address,recipient);
const ix=issueInstructions({issuer,recipient,...pointers,accounts:[null,null,null]});
const message=pipe(createTransactionMessage({version:0}),m=>setTransactionMessageFeePayerSigner(issuer,m),m=>setTransactionMessageLifetimeUsingBlockhash({blockhash:'11111111111111111111111111111111',lastValidBlockHeight:0n},m),m=>appendTransactionMessageInstructions(ix,m));
const tx=getBase64EncodedWireTransaction(await signTransactionMessageWithSigners(message));
const input=JSON.stringify({program,payer:issuer.address,elf:bytecode.subarray(45).toString('base64'),tx,addresses:[pointers.credential,pointers.schema,pointers.proof]});
const runner=spawnSync(process.env.GS_SIM_PYTHON || 'python',['simulate.py'],{input,encoding:'utf8',timeout:30000});
if(runner.error || runner.status!==0) throw Error(runner.error?.message || runner.stderr);
const accounts=JSON.parse(runner.stdout).map(a=>({exists:true,address:a.address,programAddress:a.owner,data:Uint8Array.from(Buffer.from(a.bytes,'base64'))}));
const credential=decodeCredential(accounts[0]);
const schema=decodeSchema(accounts[1]);
const proof=decodeAttestation(accounts[2]);
const values=deserializeAttestationData(schema.data,proof.data.data);
checkClaim({credential,schema,proof,values},{issuer:issuer.address,recipient,...pointers},BigInt(Math.floor(Date.now()/1000)));
console.log('PASS LiteSVM: executed devnet SAS program; created credential, schema, rank-55 attestation and independently decoded all three accounts.');
