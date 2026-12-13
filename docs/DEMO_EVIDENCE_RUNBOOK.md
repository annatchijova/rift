# Preprod demo evidence runbook

Use this runbook for a fresh end-to-end demonstration after a frontend or
validator change. The goal is to leave a reproducible chain record and a
wallet-free visual record for reviewers.

## 1. Freeze the build before touching preprod

Record these values in the terminal log and in the deployment manifest:

```bash
git rev-parse HEAD
git status --short
aiken --version
node --version
```

Build from that exact checkout:

```bash
just build
just test-on-chain test-off-chain
npm run build --prefix frontend
```

Do not restart a frontend server from a different checkout during the same
deployment. A long-running server can retain a stale parameterized validator.

## 2. Drive the real preprod flow

Use a fresh asset identifier and a new seed UTxO. Record every submitted hash,
then wait for chain confirmation before starting the next step.

| Step | Expected observation | Evidence to record |
|---|---|---|
| Register | Asset appears as `ACTIVE` | Confirmed register transaction and policy/unit |
| First withdrawal | Credit gate accepts the operation | Confirmed release transaction |
| Propose | Asset enters `UNDER_REVIEW` | Confirmed proposal transaction |
| Confirm | Claim is confirmed and the challenge window opens | Confirmed quorum transaction |
| Wait | Challenge window expires | Exact expiry configuration and observed time |
| Finalize | Asset becomes `IMPAIRED` | Confirmed finalize transaction |
| Second withdrawal | Same consumer is rejected during evaluation | No fake transaction hash; preserve the wallet/Ogmios error and screenshot |

The last row is a validation failure, not a missing result. Never describe a
submitted transaction as confirmed until an indexer or explorer finds it in a
block.

## 3. Run the independent verifier

After finalization, run the verifier against the new asset and include the
confirmed transaction sequence:

```bash
BLOCKFROST_PROJECT_ID=<preprod key or Demeter URL> \
  node scripts/verify-preprod.mjs \
  --address <fresh script address> \
  --unit <fresh policy id plus token name in hex> \
  --tx <register tx> \
  --tx <first release tx> \
  --tx <proposal tx> \
  --tx <confirm tx> \
  --tx <finalize tx>
```

The verifier must report the current datum independently of the frontend and
must identify each supplied transaction as included in the chain. The rejected
second withdrawal is checked by the consumer validator and therefore has no
confirmed transaction hash to pass to this command.

## 4. Capture wallet-free evidence

Save screenshots under `visual/` using stable names:

| File | Required content |
|---|---|
| `rift-landing.png` | Hook, product explanation and replay link |
| `rift-replay-active.png` | First withdrawal accepted while `ACTIVE` |
| `rift-replay-impaired.png` | Second withdrawal rejected after `IMPAIRED` |
| `rift-product-demo.png` | State machine or live product controls |
| `rift-independent-verifier.png` | Ledger-derived state and transaction checks |
| `rift-attester-availability.png` | Availability prototype, if exposed by the frontend |

Do not capture wallet seed phrases, private keys, provider keys, extension
popups containing personal data or unconfirmed hashes presented as final
evidence. A screenshot demonstrates the interface; the transaction link and
independent verifier establish the chain claim.

## 5. Update the evidence index

After the run, update [`DEPLOYMENT_MANIFEST.md`](DEPLOYMENT_MANIFEST.md) with:

- repository commit and tool versions;
- asset identifier, policy ID, unit and script addresses;
- challenge window and configured quorum parameters;
- every confirmed transaction hash;
- the final observed state;
- the exact error and absence of a hash for the rejected withdrawal;
- a link to the published screenshots.

Then update the README's deployment section only after the verifier and the
manifest agree. Keep older instances as historical evidence; do not silently
replace their identity with the new deployment.

## 6. Final reviewer path

A reviewer who does not connect a wallet should be able to follow this order:

1. Open the hosted landing page and inspect the replay screenshots.
2. Open the Cardanoscan links from the deployment manifest.
3. Open the independent verifier page or run the CLI.
4. Read the Q&A for scope, trust assumptions and limitations.
5. Inspect the source and the test counts.

This path separates visual evidence, ledger evidence and source-level evidence.
