# Verify the workshop passport

The fictional issuing club signs the statement that this builder led a Solana workshop and recognizes rank 55. A second club can download the JSON and verify the signature against its trusted issuer key. No email address, login token or private key appears in the proof.

## Independent check

From this directory, install the locked dependencies with `npm ci` (Node 24), then run:

```sh
npm run verify:passport -- path/to/downloaded-passport.json
```

Omit the path to check the bundled example. Once dependencies are installed this operation works offline. The verifier checks the issuer's Ed25519 signature, the expected SAS instructions, recipient, contribution and rank, and the three program-owned accounts created by the simulated transaction. The club's trusted issuer and example recipient are pinned in `passport.mjs` independently of the presented JSON. The signature proves which key issued the statement. The organizer remains responsible for its factual accuracy.

## Replay the signed transaction

Install Python 3.11+ and `solders==0.29.0` into a virtual environment. Set `GS_SIM_PYTHON` to its Python executable, then run:

```sh
node simulation.mjs --replay passport-fixture.json
```

The runner reads the deployed Solana Attestation Service program binary from public Solana Devnet. Its SHA-256 must match the archived binary digest. The runner executes the signed transaction in a fresh LiteSVM bank and compares every resulting account byte with the export. Set `GS_SIM_ELF` to a saved copy of the same program binary to replay offline. The transaction uses a synthetic blockhash. Signature verification is enabled and blockhash validation is disabled in this isolated bank. The signature has no public Explorer entry. The production app reads the static public receipt and runs the verifier in Node, so it needs neither Python nor network access for this feature.

## Generate a separate example

`node simulation.mjs --export another-passport.json` uses fresh disposable signing keys and refuses to overwrite an existing file. Only the public receipt is saved. Its issuer and recipient differ from the bundled sample, so it belongs to a separate trust configuration. Repeat the replay command with its filename to reproduce its simulated account state.

[Solana Attestation Service](https://solana.com/docs/tools/attestations/overview)
