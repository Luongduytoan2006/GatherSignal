# GS-PASSPORT · Cross-club Solana demo

Owner: integration. Reviewers: chain and frontend. Status: in progress.

Club A issues a fictional builder milestone, Club B verifies it and uses it for an actual club-form signup. Run the Solana attestation program in a local simulated ledger, preserve verifiable evidence, label every simulated result and keep it separate from public devnet verification. A seeded member uses normal email login.

Verify the issuer, signed proof, intended holder and milestone against trusted configuration. Reject a mismatch before any database write. Enforce the account and event on the server, keep registration idempotent, preserve its weight snapshot and remove its contribution on cancellation. No private keys or login credentials in Git. Test the chain fixture, API and deployed registration flow.
