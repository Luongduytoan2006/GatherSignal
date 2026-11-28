import { address, createSolanaRpc } from '@solana/kit';
import { deserializeAttestationData, fetchAttestation, fetchCredential, fetchSchema, findAttestationPda, findCredentialPda, findSchemaPda, SOLANA_ATTESTATION_SERVICE_PROGRAM_ADDRESS as program } from '@solana/attestation';

export const rpc = createSolanaRpc('https://api.devnet.solana.com');
export const credentialName = 'GatherSignal';
export const schemaName = 'BuilderRank';

export async function addresses(issuer, recipient) {
  const [credential] = await findCredentialPda({ authority: issuer, name: credentialName });
  const [schema] = await findSchemaPda({ credential, name: schemaName, version: 1 });
  const [proof] = await findAttestationPda({ credential, schema, nonce: recipient });
  return { credential, schema, proof };
}

export function checkClaim({credential, schema, proof, values}, expected, now) {
  const valid = [credential, schema, proof].every(a => a.programAddress === program)
    && credential.address === expected.credential && credential.data.authority === expected.issuer
    && credential.data.authorizedSigners.includes(expected.issuer)
    && schema.address === expected.schema && !schema.data.isPaused && schema.data.credential === credential.address
    && proof.address === expected.proof && proof.data.schema === schema.address && proof.data.credential === credential.address
    && proof.data.nonce === expected.recipient && proof.data.signer === expected.issuer
    && (proof.data.expiry === 0n || proof.data.expiry > now)
    && values.topic === 'solana' && values.rank === 55;
  if (!valid) throw new Error('Chứng nhận không hợp lệ cho hồ sơ hoặc mốc 55.');
}

export async function verify(personId, proofAddress, boundWallet) {
  if (personId !== 'builder' || !process.env.GS_ISSUER_ADDRESS || !boundWallet) {
    throw new Error('Cần cấu hình ví bên cấp và ví builder cho hồ sơ demo.');
  }
  const issuer = address(process.env.GS_ISSUER_ADDRESS);
  const recipient = address(boundWallet);
  const expected = { ...await addresses(issuer, recipient), issuer, recipient };
  if (proofAddress !== expected.proof) throw new Error('Địa chỉ chứng nhận không khớp hồ sơ.');
  const config = { commitment: 'confirmed', abortSignal: AbortSignal.timeout(10000) };
  const [credential, schema, proof] = await Promise.all([
    fetchCredential(rpc, expected.credential, config), fetchSchema(rpc, expected.schema, config), fetchAttestation(rpc, expected.proof, config)
  ]);
  const values = deserializeAttestationData(schema.data, proof.data.data);
  checkClaim({credential, schema, proof, values}, expected, BigInt(Math.floor(Date.now()/1000)));
}
