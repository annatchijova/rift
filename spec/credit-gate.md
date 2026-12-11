# RIFT credit gate consumer

`rift_credit_gate` is a separate consumer validator. It demonstrates a
reference-input integration with the RIFT state NFT. A transaction spends one
consumer UTxO and may release its full value to the configured beneficiary
only when a reference input carries the exact RIFT policy ID, token name and
logical `asset_id`, with an `Active` datum state.

The consumer does not spend or recreate the RIFT UTxO. It authenticates the
reference by the policy ID and asset name, then checks the inline datum. A
reference with `UnderReview`, `Impaired`, a different NFT, or no matching
reference fails validation. The consumer's own input value is paid in full to
the parameterized beneficiary, preserving the locked value during the gate
operation.

The four script parameters are the RIFT policy ID, token name bytes, logical
asset ID bytes, and beneficiary payment key hash. The reference output must
use that policy as its payment script credential. The beneficiary signs the
release. Exactly one script input may be spent and one output must pay the
full deposited value to the beneficiary's key. Wallet inputs fund fees.
The escrow's own datum carries no authority. The builder supplies inline unit.
A deposit can stay locked indefinitely if the referenced asset becomes terminal.

Use `CreditGateContract.deposit(params, value)` to fund the escrow and
`release(params, escrowUtxo, riftReferenceUtxo)` to build the withdrawal.
Both return unsigned transactions. Use the matching beneficiary address and
payment key hash. Run `just test-integration` with Yaci installed for the
funded example and the state checks.

This is a composability demonstration. It does not force protocols that do
not integrate the consumer to consult RIFT, and it does not revoke a consumer
transaction that was already confirmed before a later RIFT transition.
