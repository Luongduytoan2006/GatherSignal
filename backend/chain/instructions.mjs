import { getCreateCredentialInstruction, getCreateSchemaInstruction, getCreateAttestationInstruction, SchemaDataType, serializeAttestationData } from '@solana/attestation';
import {schemaName,credentialName} from './proof.mjs';

export function issueInstructions({issuer, recipient, credential, schema, proof, accounts, contribution}) {
  const fieldNames = ['topic','rank'];
  const layout = [SchemaDataType.String,SchemaDataType.U8];
  const values = {topic:'solana',rank:55};
  if (contribution) {
    fieldNames.push('contribution');
    layout.push(SchemaDataType.String);
    values.contribution = contribution;
  }
  const instructions = [];
  if (!accounts[0]) instructions.push(getCreateCredentialInstruction({payer:issuer,authority:issuer,credential,name:credentialName,signers:[issuer.address]}));
  if (!accounts[1]) instructions.push(getCreateSchemaInstruction({payer:issuer,authority:issuer,credential,schema,name:schemaName,description:'GatherSignal community recognition',fieldNames,layout}));
  if (!accounts[2]) {
    const data = serializeAttestationData({fieldNames,layout}, values);
    instructions.push(getCreateAttestationInstruction({payer:issuer,authority:issuer,credential,schema,attestation:proof,nonce:recipient,expiry:0,data}));
  }
  return instructions;
}
