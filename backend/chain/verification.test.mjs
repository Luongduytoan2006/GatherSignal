import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSigner } from '@solana/kit';
import { SchemaDataType, serializeAttestationData, deserializeAttestationData, SOLANA_ATTESTATION_SERVICE_PROGRAM_ADDRESS as program } from '@solana/attestation';
import { addresses, checkClaim } from './proof.mjs';
const issuer = (await generateKeyPairSigner()).address;
const recipient = (await generateKeyPairSigner()).address;
const expected = {...await addresses(issuer, recipient), issuer, recipient};
const fields = {fieldNames:['topic','rank'], layout:[SchemaDataType.String, SchemaDataType.U8]};
const claim = {
  credential:{address:expected.credential, programAddress:program, data:{authority:issuer,authorizedSigners:[issuer]}},
  schema:{address:expected.schema,programAddress:program,data:{credential:expected.credential,isPaused:false}},
  proof:{address:expected.proof,programAddress:program,data:{schema:expected.schema, credential:expected.credential, nonce:recipient,signer:issuer, expiry:0n}},
  values:deserializeAttestationData(fields,serializeAttestationData(fields,{topic:'solana',rank:55}))
};
test('authorized SAS account and serialized Solana rank 55',()=>checkClaim(claim,expected,21n));
for(const [name,change] of [
  ['foreign program',c=>c.proof.programAddress=recipient],['wrong wallet',c=>c.proof.data.nonce=issuer],
  ['untrusted signer',c=>c.proof.data.signer=recipient],['unauthorized signer',c=>c.credential.data.authorizedSigners=[]],
  ['paused schema',c=>c.schema.data.isPaused=true],['expired credential claim',c=>c.proof.data.expiry=20n],
  ['wrong rank',c=>c.values.rank=25],['wrong topic',c=>c.values.topic='other']
]){
  test(name,()=>{const copy=structuredClone(claim);change(copy);assert.throws(()=>checkClaim(copy,expected,21n));});
}
