# Backend work item • GS-BE

The backend folder was empty. The approved initiative is a local two-club GatherSignal demo. The client sends JSON through the local frontend proxy. Nest controllers validate the session and route ownership, services apply score and identity rules, and a SQLite repository persists changes. The database uses integer tenths.

## Acceptance agreed before implementation

| Operation | Principal | Acceptance/evidence |
| --- | --- | --- |
| Read state and search | Guest | Two zero-heat events, public profiles only, no email in public data, AI answers grounded in public facts |
| Switch persona | Loopback demo | Allowlisted identity only, expiring server session, local origin and host checks |
| Preview/import Luma export | Club A host | Preview read-only, all-or-none commit, approved only, timestamps reject stale updates, duplicate input and repeated check-ins have one effect |
| Join/cancel Club B | Authenticated self | Identity comes from session, repeated requests stable, cancel removes exact frozen weight |
| Grant / verify | Admin | Demo grant saves a public review reason. Devnet approval validates a unique attestation account against the builder's signature-linked wallet. Promotion resets the fractional score. |
| Attend across events | Host | Each event credits at most once, fractional score capped at 0.9, registration snapshot remains immutable for each active registration |

Alternative designs considered were a mutable heat counter (risks drift), and heat derived from current profile scores (retroactively changes past registrations). Sum active frozen integer weights instead. A CSV upload cannot establish account ownership or public-name consent. Unclaimed imported names remain private. Missing Luma timestamps limit ordering: repeated snapshots must never resurrect a cancelled earlier registration, and an ambiguous reactivation requires a dated row. Commit recalculates preview in a single SQLite transaction. Check-in history survives cancellation and promotions never re-award historical check-ins.

Verification uses disposable SQLite databases, isolated sessions and synthetic addresses. Run `npm run build`, then `npm test` and test through the actual HTTP interface.

## Delivery evidence · 2026-11-28

The HTTP suite runs a real Nest listener on an ephemeral loopback port. Fourteen tests passed, covering ordinary, unauthenticated, admin and host sessions, CSV atomicity, private guests, stale records, replay protection, score and registration snapshots, SQLite persistence, review rationale, and model evidence. A separate fixture exercises success and rejection at the SAS verifier boundary. The wallet test signs the actual server nonce with Ed25519 and checks expiry, replacement, session mismatch, forged signatures, replay and duplicate ownership. Local qwen3:8b returned mode `llm` and event `b` for a beginner workshop in Đà Nẵng via the real HTTP endpoint.

Discovery evaluates dates in the Đà Nẵng timezone, including explicit ISO dates, Vietnamese dates/ranges, months, relative days and weeks. The local fallback covers the small seeded catalog with rules. Devnet publication and Luma source limitations are recorded in the shared QA log.
