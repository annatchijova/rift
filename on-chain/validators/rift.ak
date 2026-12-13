//// RIFT asset state machine -- the single complete vertical flow this
//// hackathon entry builds (see ../../docs/TOOLS.md "Scope discipline").
////
//// One real-world asset (the demo house) is registered once as an NFT whose
//// datum carries its state. The token persists; what changes is which
//// financial operations its current state allows. This validator never
//// decides that a real-world event occurred -- it enforces who may claim
//// one, how a quorum confirms it, how long a challenge window stays open,
//// and what a confirmed, unchallenged transition is allowed to block.
////
//// Authorization reuses ContractsLibrary's `members_signed` (Apache-2.0,
//// `contracts_library/smart_wallet/checks`) -- a pure M-of-N predicate over
//// `extra_signatories` -- instead of writing a new signature-counting
//// primitive. The full Smart Wallet multivalidator and its Settings-sourced
//// config are not used: for this one-asset demo, the quorum is pinned as
//// validator parameters, documented here as a scope simplification rather
//// than pretended to be the general case.
////
//// `RiftDatum`'s three "while a determination is in flight" fields
//// (`evidence_hash`, `requested_state`, `challenge_deadline`) are plain
//// `ByteArray`/`AssetState`/`Int`, not `Option`, with a sentinel standing in
//// for "unset" (`#""`, `Active`, `0`). This is a deliberate workaround, not
//// an oversight: `expect <Record> = data` casting a `None` value through
//// Aiken v1.1.24, inside this project's exact combination of a multi-purpose
//// validator plus the `contracts_library` import, reproducibly crashes with
//// a `HeadList`-on-empty-list builtin error -- confirmed against both
//// MeshJS's local evaluator and a live devnet's Ogmios (the real ledger
//// evaluator), so it is not an artifact of one evaluator. `Some(x)` does not
//// crash; only the zero-field `None` alternative does. Avoiding `Option`
//// entirely in any `expect`-cast record sidesteps it without waiting on an
//// upstream fix.

use aiken/collection/dict
use aiken/collection/list
use aiken/crypto.{VerificationKeyHash}
use aiken/interval.{Finite}
use cardano/address.{Script}
use cardano/assets.{AssetName, PolicyId}
use cardano/transaction.{
  InlineDatum, Input, Output, OutputReference, Transaction, find_input,
  placeholder,
}
use contracts_library/smart_wallet/checks.{members_signed}
use helpers.{mock_input, mock_output_reference, test_policy_id, test_token_name}

// --------------------------------- TYPES ---------------------------------
// ---------------------------------------------------------------------------

/// The asset's material state. Only the transition this hackathon demo
/// builds is modeled: `Active -> UnderReview -> Impaired`. `Recovered`,
/// `Resolved` and `Destroyed-with-residual-rights` are named in the project's
/// own design notes but deliberately not implemented here -- see
/// `docs/TOOLS.md`'s scope discipline.
pub type AssetState {
  Active
  UnderReview
  Impaired
}

/// State carried by the asset's identity NFT. `evidence_hash` (`#""` when
/// unset), `requested_state` (`Active` when unset -- never itself a valid
/// request, since only `Impaired` is ever requested in this slice),
/// `confirmed` and `challenge_deadline` (`0` when unset) are meaningful only
/// while a determination is in flight (from `ProposeAttestation` through
/// `FinalizeTransition` or `Dispute`); they are cleared back to their
/// sentinel/`False` whenever the asset returns to a resting state (`Active`
/// or `Impaired`).
pub type RiftDatum {
  asset_id: ByteArray,
  state: AssetState,
  evidence_hash: ByteArray,
  requested_state: AssetState,
  confirmed: Bool,
  challenge_deadline: Int,
}

pub type MintAction {
  Register
}

pub type RiftRedeemer {
  /// A single attester claims `requested_state`, with the hash of the
  /// evidence they are relying on. Opens the review; does not determine
  /// anything.
  ProposeAttestation { evidence_hash: ByteArray, requested_state: AssetState }
  /// The quorum confirms the pending claim and pins the challenge deadline
  /// to the transaction's validity upper bound (finite) plus the baked
  /// `challenge_window`, so the deadline can never be set earlier than the
  /// true confirmation time.
  QuorumConfirm
  /// The quorum reverts a claim that is not yet final: either an
  /// unconfirmed proposal (withdrawing it) or a confirmed one. The asset
  /// returns to `Active`. Confirmed claims may be disputed only before the deadline.
  Dispute
  /// Permissionless once the challenge window has elapsed with no dispute:
  /// the claimed transition becomes final.
  FinalizeTransition
  /// Models a financial operation gated on the asset's current state. No
  /// lending/collateral contract exists in this slice (ContractsLibrary has
  /// none either, see docs/TOOLS.md) -- this only proves the precondition:
  /// the operation is admitted exactly when `state == Active`, and the UTxO
  /// is otherwise left unchanged.
  RequestFinancialOperation
}

// ------------------------------- VALIDATOR --------------------------------
// ---------------------------------------------------------------------------

validator rift_asset(
  seed_utxo: OutputReference,
  asset_id: ByteArray,
  token_name: AssetName,
  members: List<VerificationKeyHash>,
  threshold: Int,
  challengers: List<VerificationKeyHash>,
  challenge_threshold: Int,
  challenge_window: Int,
) {
  mint(redeemer: MintAction, own_policy: PolicyId, tx: Transaction) {
    let Register = redeemer
    let Transaction { inputs, mint, outputs, .. } = tx
    expect [Pair(minted_name, amount)] =
      mint
        |> assets.tokens(own_policy)
        |> dict.to_pairs()
    expect Some(_seed) =
      list.find(inputs, fn(input) { input.output_reference == seed_utxo })
    expect Some(registered) =
      list.find(
        outputs,
        fn(output) { assets.has_nft(output.value, own_policy, token_name) },
      )
    expect InlineDatum(raw) = registered.datum
    expect new_datum: RiftDatum = raw
    and {
      amount == 1 && minted_name == token_name,
      registered.address.payment_credential == Script(own_policy),
      new_datum.asset_id == asset_id,
      new_datum.state == Active,
      new_datum.evidence_hash == "",
      new_datum.requested_state == Active,
      new_datum.confirmed == False,
      new_datum.challenge_deadline == 0,
    }
  }

  spend(
    datum: Option<RiftDatum>,
    redeemer: RiftRedeemer,
    own_ref: OutputReference,
    self: Transaction,
  ) {
    expect Some(old_datum) = datum
    expect Some(own_input) = find_input(self.inputs, own_ref)
    expect Script(own_hash) = own_input.output.address.payment_credential
    expect assets.has_nft(own_input.output.value, own_hash, token_name)

    when redeemer is {
      ProposeAttestation { evidence_hash, requested_state } ->
        and {
          old_datum.state == Active,
          requested_state == Impaired,
          evidence_hash != "",
          members_signed(members, 1, self.extra_signatories),
          continuation_matches(
            own_input,
            own_hash,
            token_name,
            self,
            RiftDatum {
              ..old_datum,
              state: UnderReview,
              evidence_hash: evidence_hash,
              requested_state: requested_state,
              confirmed: False,
              challenge_deadline: 0,
            },
          ),
        }

      QuorumConfirm -> {
        expect Finite(now_upper) = self.validity_range.upper_bound.bound_type
        and {
          old_datum.state == UnderReview,
          old_datum.confirmed == False,
          old_datum.evidence_hash != "",
          members_signed(members, threshold, self.extra_signatories),
          continuation_matches(
            own_input,
            own_hash,
            token_name,
            self,
            RiftDatum {
              ..old_datum,
              confirmed: True,
              challenge_deadline: now_upper + challenge_window,
            },
          ),
        }
      }

      // Accepts both a confirmed and an unconfirmed claim. Requiring
      // `confirmed == True` here (as before) left an unconfirmed proposal,
      // opened by one attester, with no exit: the asset stayed UnderReview
      // and the financial gate stayed closed (spec/rift.md, F1).
      //
      // Withdrawing an unconfirmed claim is still a `members` quorum
      // decision -- nothing has been attested to yet. Reversing a confirmed
      // claim is different: letting the same `members`/`threshold` quorum
      // that just confirmed it also dispute it means Confirm and Dispute
      // share one authority rule, so no independent challenger exists
      // (spec/rift.md, F3; UMA/Polymarket's $7M precedent). A confirmed
      // claim can only be disputed by the separate `challengers` quorum.
      Dispute ->
        and {
          old_datum.state == UnderReview,
          if old_datum.confirmed {
            dispute_before_deadline(
              self.validity_range,
              old_datum.challenge_deadline,
            ) && members_signed(
              challengers,
              challenge_threshold,
              self.extra_signatories,
            )
          } else {
            members_signed(members, threshold, self.extra_signatories)
          },
          continuation_matches(
            own_input,
            own_hash,
            token_name,
            self,
            RiftDatum {
              ..old_datum,
              state: Active,
              evidence_hash: "",
              requested_state: Active,
              confirmed: False,
              challenge_deadline: 0,
            },
          ),
        }

      FinalizeTransition -> {
        expect Finite(now_lower) = self.validity_range.lower_bound.bound_type
        and {
          old_datum.state == UnderReview,
          old_datum.confirmed == True,
          now_lower >= old_datum.challenge_deadline,
          continuation_matches(
            own_input,
            own_hash,
            token_name,
            self,
            RiftDatum {
              ..old_datum,
              state: old_datum.requested_state,
              evidence_hash: "",
              requested_state: Active,
              confirmed: False,
              challenge_deadline: 0,
            },
          ),
        }
      }

      RequestFinancialOperation ->
        and {
          old_datum.state == Active,
          continuation_matches(own_input, own_hash, token_name, self, old_datum),
        }
    }
  }

  else(_) {
    fail
  }
}

fn dispute_before_deadline(range: interval.Interval, deadline: Int) -> Bool {
  when range.upper_bound.bound_type is {
    Finite(upper) ->
      upper < deadline || upper == deadline && !range.upper_bound.is_inclusive
    _ -> False
  }
}

/// Every action re-outputs exactly one UTxO at the asset's own script
/// address, carrying its identity NFT and the expected new datum, with its
/// entire value unchanged, including lovelace -- the same "pair the spent
/// UTxO with exactly one continuation" shape ContractsLibrary's own contracts
/// use (smart_wallet, event-triggered-assets).
fn continuation_matches(
  own_input: Input,
  own_hash: ByteArray,
  token_name: AssetName,
  tx: Transaction,
  expected_datum: RiftDatum,
) -> Bool {
  expect Some(continuation) =
    list.find(
      tx.outputs,
      fn(output) { assets.has_nft(output.value, own_hash, token_name) },
    )
  expect InlineDatum(raw) = continuation.datum
  expect new_datum: RiftDatum = raw
  and {
    continuation.address == own_input.output.address,
    continuation.reference_script == None,
    continuation.value == own_input.output.value,
    new_datum == expected_datum,
  }
}

// --------------------------------- TESTS ---------------------------------
// ---------------------------------------------------------------------------

const member_a = #"00000000000000000000000000000000000000000000000001"

const member_b = #"00000000000000000000000000000000000000000000000002"

const member_c = #"00000000000000000000000000000000000000000000000003"

const test_members = [member_a, member_b, member_c]

const test_threshold = 2

const challenger_x = #"00000000000000000000000000000000000000000000000004"

const challenger_y = #"00000000000000000000000000000000000000000000000005"

const challenger_z = #"00000000000000000000000000000000000000000000000006"

// Disjoint from `test_members` -- F3's whole point is that the quorum
// authorized to confirm a claim is not the quorum authorized to dispute it.
const test_challengers = [challenger_x, challenger_y, challenger_z]

const test_challenge_threshold = 2

const test_challenge_window = 3_600_000

const test_asset_id = "RIFT-HOUSE-001"

const test_seed = mock_output_reference(0)

fn asset_value() -> assets.Assets {
  assets.merge(
    assets.from_lovelace(2_000_000),
    assets.from_asset(test_policy_id, test_token_name, 1),
  )
}

fn asset_output(datum: RiftDatum) -> Output {
  Output {
    address: address.from_script(test_policy_id),
    value: asset_value(),
    datum: InlineDatum(datum),
    reference_script: None,
  }
}

fn output_with(datum: RiftDatum, value: assets.Assets) -> Output {
  Output {
    address: address.from_script(test_policy_id),
    value,
    datum: InlineDatum(datum),
    reference_script: None,
  }
}

fn drained_value() -> assets.Assets {
  assets.merge(
    assets.from_lovelace(1),
    assets.from_asset(test_policy_id, test_token_name, 1),
  )
}

fn asset_input(datum: RiftDatum) -> Input {
  Input { output_reference: test_seed, output: asset_output(datum) }
}

fn resting_datum(state: AssetState) -> RiftDatum {
  RiftDatum {
    asset_id: test_asset_id,
    state,
    evidence_hash: "",
    requested_state: Active,
    confirmed: False,
    challenge_deadline: 0,
  }
}

fn in_review_datum(confirmed: Bool, challenge_deadline: Int) -> RiftDatum {
  RiftDatum {
    asset_id: test_asset_id,
    state: UnderReview,
    evidence_hash: "ipfs://evidence",
    requested_state: Impaired,
    confirmed,
    challenge_deadline,
  }
}

test register_mints_and_locks_active() {
  let tx =
    Transaction {
      ..placeholder,
      inputs: [mock_input(test_seed)],
      mint: assets.from_asset(test_policy_id, test_token_name, 1),
      outputs: [asset_output(resting_datum(Active))],
    }
  rift_asset.mint(
    test_seed,
    test_asset_id,
    test_token_name,
    test_members,
    test_threshold,
    test_challengers,
    test_challenge_threshold,
    test_challenge_window,
    Register,
    test_policy_id,
    tx,
  )
}

test propose_attestation_success() {
  let old_datum = resting_datum(Active)
  let tx =
    Transaction {
      ..placeholder,
      inputs: [asset_input(old_datum)],
      extra_signatories: [member_a],
      outputs: [
        asset_output(
          RiftDatum {
            ..old_datum,
            state: UnderReview,
            evidence_hash: "ipfs://evidence",
            requested_state: Impaired,
          },
        ),
      ],
    }
  rift_asset.spend(
    test_seed,
    test_asset_id,
    test_token_name,
    test_members,
    test_threshold,
    test_challengers,
    test_challenge_threshold,
    test_challenge_window,
    Some(old_datum),
    ProposeAttestation { evidence_hash: "ipfs://evidence", requested_state: Impaired },
    test_seed,
    tx,
  )
}

test propose_attestation_fails_without_any_signer() fail {
  let old_datum = resting_datum(Active)
  let tx =
    Transaction {
      ..placeholder,
      inputs: [asset_input(old_datum)],
      extra_signatories: [],
      outputs: [
        asset_output(
          RiftDatum {
            ..old_datum,
            state: UnderReview,
            evidence_hash: "ipfs://evidence",
            requested_state: Impaired,
          },
        ),
      ],
    }
  rift_asset.spend(
    test_seed,
    test_asset_id,
    test_token_name,
    test_members,
    test_threshold,
    test_challengers,
    test_challenge_threshold,
    test_challenge_window,
    Some(old_datum),
    ProposeAttestation { evidence_hash: "ipfs://evidence", requested_state: Impaired },
    test_seed,
    tx,
  )
}

test propose_attestation_fails_when_not_active() fail {
  let old_datum = in_review_datum(False, 0)
  let tx =
    Transaction {
      ..placeholder,
      inputs: [asset_input(old_datum)],
      extra_signatories: [member_a],
      outputs: [asset_output(old_datum)],
    }
  rift_asset.spend(
    test_seed,
    test_asset_id,
    test_token_name,
    test_members,
    test_threshold,
    test_challengers,
    test_challenge_threshold,
    test_challenge_window,
    Some(old_datum),
    ProposeAttestation { evidence_hash: "ipfs://evidence", requested_state: Impaired },
    test_seed,
    tx,
  )
}

test quorum_confirm_success() {
  let old_datum = in_review_datum(False, 0)
  let tx =
    Transaction {
      ..placeholder,
      inputs: [asset_input(old_datum)],
      extra_signatories: [member_a, member_b],
      validity_range: interval.between(1_000_000, 1_000_000),
      outputs: [
        asset_output(
          RiftDatum {
            ..old_datum,
            confirmed: True,
            challenge_deadline: 1_000_000 + test_challenge_window,
          },
        ),
      ],
    }
  rift_asset.spend(
    test_seed,
    test_asset_id,
    test_token_name,
    test_members,
    test_threshold,
    test_challengers,
    test_challenge_threshold,
    test_challenge_window,
    Some(old_datum),
    QuorumConfirm,
    test_seed,
    tx,
  )
}

test quorum_confirm_fails_below_threshold() fail {
  let old_datum = in_review_datum(False, 0)
  let tx =
    Transaction {
      ..placeholder,
      inputs: [asset_input(old_datum)],
      extra_signatories: [member_a],
      validity_range: interval.between(1_000_000, 1_000_000),
      outputs: [
        asset_output(
          RiftDatum {
            ..old_datum,
            confirmed: True,
            challenge_deadline: 1_000_000 + test_challenge_window,
          },
        ),
      ],
    }
  rift_asset.spend(
    test_seed,
    test_asset_id,
    test_token_name,
    test_members,
    test_threshold,
    test_challengers,
    test_challenge_threshold,
    test_challenge_window,
    Some(old_datum),
    QuorumConfirm,
    test_seed,
    tx,
  )
}

// A confirmed claim is disputed by the independent `challengers` quorum,
// not by `members` (spec/rift.md, F3) -- see
// `dispute_confirmed_fails_for_members_quorum` below for the negative case.
fn confirmed_dispute(range: interval.Interval) -> Bool {
  let old_datum = in_review_datum(True, 1_000_000)
  let tx =
    Transaction {
      ..placeholder,
      inputs: [asset_input(old_datum)],
      extra_signatories: [challenger_x, challenger_z],
      validity_range: range,
      outputs: [asset_output(resting_datum(Active))],
    }
  rift_asset.spend(
    test_seed,
    test_asset_id,
    test_token_name,
    test_members,
    test_threshold,
    test_challengers,
    test_challenge_threshold,
    test_challenge_window,
    Some(old_datum),
    Dispute,
    test_seed,
    tx,
  )
}

test dispute_reverts_to_active() {
  confirmed_dispute(interval.before(999_999))
}

test dispute_accepts_exclusive_deadline() {
  confirmed_dispute(interval.entirely_before(1_000_000))
}

test dispute_rejects_inclusive_deadline() fail {
  confirmed_dispute(interval.before(1_000_000))
}

test dispute_rejects_after_deadline() fail {
  confirmed_dispute(interval.entirely_before(1_000_001))
}

test confirmed_dispute_requires_upper_bound() fail {
  confirmed_dispute(interval.everything)
}

// F3 (spec/rift.md §8): the quorum that confirmed the claim is not, on its
// own, an independent challenger. Full `members` quorum signatures on a
// confirmed claim -- with zero `challengers` among them -- must not pass.
test dispute_confirmed_fails_for_members_quorum() fail {
  let old_datum = in_review_datum(True, 1_000_000)
  let tx =
    Transaction {
      ..placeholder,
      inputs: [asset_input(old_datum)],
      extra_signatories: [member_a, member_b, member_c],
      validity_range: interval.before(999_999),
      outputs: [asset_output(resting_datum(Active))],
    }
  rift_asset.spend(
    test_seed,
    test_asset_id,
    test_token_name,
    test_members,
    test_threshold,
    test_challengers,
    test_challenge_threshold,
    test_challenge_window,
    Some(old_datum),
    Dispute,
    test_seed,
    tx,
  )
}

// F3 (spec/rift.md §8), the limit of the fix: the validator separates the
// two *parameters*, but it never checks that the two *lists* are disjoint.
// Both are chosen by whoever compiles the script. Deploy an instance whose
// `challengers` contains the same keys as `members`, and the quorum that
// confirmed a claim can reverse it on its own -- the very situation F3 was
// raised about. This test passes, and that is the finding: independence is
// a property of a deployment's configuration, not of the protocol.
//
// It is written as a demonstration rather than a `fail` test on purpose. A
// `fail` here would assert that the validator rejects the overlap, which it
// does not; this asserts what it actually does, so the day disjointness is
// enforced on-chain, this test turns red and has to be rewritten. Raised by
// Kimi in adversarial review (docs/RED_TEAM_ROUNDS.md, round 3).
test dispute_confirmed_succeeds_when_challengers_overlap_members() {
  let overlapping_challengers = [member_a, member_b, member_c]
  let old_datum = in_review_datum(True, 1_000_000)
  let tx =
    Transaction {
      ..placeholder,
      inputs: [asset_input(old_datum)],
      extra_signatories: [member_a, member_b],
      validity_range: interval.before(999_999),
      outputs: [asset_output(resting_datum(Active))],
    }
  rift_asset.spend(
    test_seed,
    test_asset_id,
    test_token_name,
    test_members,
    test_threshold,
    overlapping_challengers,
    test_challenge_threshold,
    test_challenge_window,
    Some(old_datum),
    Dispute,
    test_seed,
    tx,
  )
}

// F3 (spec/rift.md §8): a single challenger (below `challenge_threshold`)
// must not be able to dispute a confirmed claim alone.
test dispute_confirmed_fails_below_challenge_threshold() fail {
  let old_datum = in_review_datum(True, 1_000_000)
  let tx =
    Transaction {
      ..placeholder,
      inputs: [asset_input(old_datum)],
      extra_signatories: [challenger_x],
      validity_range: interval.before(999_999),
      outputs: [asset_output(resting_datum(Active))],
    }
  rift_asset.spend(
    test_seed,
    test_asset_id,
    test_token_name,
    test_members,
    test_threshold,
    test_challengers,
    test_challenge_threshold,
    test_challenge_window,
    Some(old_datum),
    Dispute,
    test_seed,
    tx,
  )
}

// F1 (spec/rift.md §8): an unconfirmed proposal opened by a single attester
// must not be able to hold the asset in UnderReview indefinitely. The quorum
// can withdraw it with the same Dispute redeemer.
test dispute_withdraws_unconfirmed_proposal() {
  let old_datum = in_review_datum(False, 0)
  let tx =
    Transaction {
      ..placeholder,
      inputs: [asset_input(old_datum)],
      extra_signatories: [member_b, member_c],
      outputs: [asset_output(resting_datum(Active))],
    }
  rift_asset.spend(
    test_seed,
    test_asset_id,
    test_token_name,
    test_members,
    test_threshold,
    test_challengers,
    test_challenge_threshold,
    test_challenge_window,
    Some(old_datum),
    Dispute,
    test_seed,
    tx,
  )
}

// The proposing attester alone (1 of a 2-of-3 quorum) cannot withdraw it:
// withdrawal is a quorum decision, like confirmation.
test dispute_unconfirmed_fails_below_threshold() fail {
  let old_datum = in_review_datum(False, 0)
  let tx =
    Transaction {
      ..placeholder,
      inputs: [asset_input(old_datum)],
      extra_signatories: [member_a],
      outputs: [asset_output(resting_datum(Active))],
    }
  rift_asset.spend(
    test_seed,
    test_asset_id,
    test_token_name,
    test_members,
    test_threshold,
    test_challengers,
    test_challenge_threshold,
    test_challenge_window,
    Some(old_datum),
    Dispute,
    test_seed,
    tx,
  )
}

test finalize_transition_fails_before_deadline() fail {
  let deadline = 1_000_000 + test_challenge_window
  let old_datum = in_review_datum(True, deadline)
  let tx =
    Transaction {
      ..placeholder,
      inputs: [asset_input(old_datum)],
      validity_range: interval.between(deadline - 1, deadline - 1),
      outputs: [asset_output(resting_datum(Impaired))],
    }
  rift_asset.spend(
    test_seed,
    test_asset_id,
    test_token_name,
    test_members,
    test_threshold,
    test_challengers,
    test_challenge_threshold,
    test_challenge_window,
    Some(old_datum),
    FinalizeTransition,
    test_seed,
    tx,
  )
}

test finalize_transition_succeeds_after_deadline() {
  let deadline = 1_000_000 + test_challenge_window
  let old_datum = in_review_datum(True, deadline)
  let tx =
    Transaction {
      ..placeholder,
      inputs: [asset_input(old_datum)],
      validity_range: interval.between(deadline, deadline),
      outputs: [asset_output(resting_datum(Impaired))],
    }
  rift_asset.spend(
    test_seed,
    test_asset_id,
    test_token_name,
    test_members,
    test_threshold,
    test_challengers,
    test_challenge_threshold,
    test_challenge_window,
    Some(old_datum),
    FinalizeTransition,
    test_seed,
    tx,
  )
}

test financial_operation_allowed_when_active() {
  let old_datum = resting_datum(Active)
  let tx =
    Transaction {
      ..placeholder,
      inputs: [asset_input(old_datum)],
      outputs: [asset_output(old_datum)],
    }
  rift_asset.spend(
    test_seed,
    test_asset_id,
    test_token_name,
    test_members,
    test_threshold,
    test_challengers,
    test_challenge_threshold,
    test_challenge_window,
    Some(old_datum),
    RequestFinancialOperation,
    test_seed,
    tx,
  )
}

test financial_operation_rejected_when_impaired() fail {
  let old_datum = resting_datum(Impaired)
  let tx =
    Transaction {
      ..placeholder,
      inputs: [asset_input(old_datum)],
      outputs: [asset_output(old_datum)],
    }
  rift_asset.spend(
    test_seed,
    test_asset_id,
    test_token_name,
    test_members,
    test_threshold,
    test_challengers,
    test_challenge_threshold,
    test_challenge_window,
    Some(old_datum),
    RequestFinancialOperation,
    test_seed,
    tx,
  )
}

test request_financial_operation_rejects_lovelace_drain() fail {
  let old_datum = resting_datum(Active)
  let tx =
    Transaction {
      ..placeholder,
      inputs: [asset_input(old_datum)],
      outputs: [output_with(old_datum, drained_value())],
    }
  rift_asset.spend(
    test_seed,
    test_asset_id,
    test_token_name,
    test_members,
    test_threshold,
    test_challengers,
    test_challenge_threshold,
    test_challenge_window,
    Some(old_datum),
    RequestFinancialOperation,
    test_seed,
    tx,
  )
}

test finalize_transition_rejects_lovelace_drain() fail {
  let deadline = 1_000_000 + test_challenge_window
  let old_datum = in_review_datum(True, deadline)
  let tx =
    Transaction {
      ..placeholder,
      inputs: [asset_input(old_datum)],
      validity_range: interval.between(deadline, deadline),
      outputs: [output_with(resting_datum(Impaired), drained_value())],
    }
  rift_asset.spend(
    test_seed,
    test_asset_id,
    test_token_name,
    test_members,
    test_threshold,
    test_challengers,
    test_challenge_threshold,
    test_challenge_window,
    Some(old_datum),
    FinalizeTransition,
    test_seed,
    tx,
  )
}

test propose_attestation_rejects_empty_evidence() fail {
  let old_datum = resting_datum(Active)
  let tx =
    Transaction {
      ..placeholder,
      inputs: [asset_input(old_datum)],
      extra_signatories: [member_a],
      outputs: [
        asset_output(
          RiftDatum {
            ..old_datum,
            state: UnderReview,
            evidence_hash: "",
            requested_state: Impaired,
          },
        ),
      ],
    }
  rift_asset.spend(
    test_seed,
    test_asset_id,
    test_token_name,
    test_members,
    test_threshold,
    test_challengers,
    test_challenge_threshold,
    test_challenge_window,
    Some(old_datum),
    ProposeAttestation { evidence_hash: "", requested_state: Impaired },
    test_seed,
    tx,
  )
}
