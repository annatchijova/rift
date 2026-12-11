//// A small consumer contract that demonstrates RIFT composability through
//// Cardano reference inputs. It releases the value locked at this script to
//// a configured beneficiary only while the authenticated RIFT NFT is Active.
//// The RIFT UTxO is read from `reference_inputs` and is not consumed here.

use aiken/collection/list
use aiken/crypto.{VerificationKeyHash}
use cardano/address.{Script, VerificationKey}
use cardano/assets.{AssetName, PolicyId}
use cardano/transaction.{InlineDatum, Input, NoDatum, Output, OutputReference, Transaction, placeholder}

pub type AssetState {
  Active
  UnderReview
  Impaired
}

pub type RiftDatum {
  asset_id: ByteArray,
  state: AssetState,
  evidence_hash: ByteArray,
  requested_state: AssetState,
  confirmed: Bool,
  challenge_deadline: Int,
}

pub type GateRedeemer {
  Release
}

validator rift_credit_gate(
  rift_policy_id: PolicyId,
  rift_token_name: AssetName,
  rift_asset_id: ByteArray,
  beneficiary: VerificationKeyHash,
) {
  spend(
    _datum: Option<Data>,
    redeemer: GateRedeemer,
    own_ref: OutputReference,
    self: Transaction,
  ) {
    let Release = redeemer
    expect Some(own_input) =
      list.find(self.inputs, fn(input) { input.output_reference == own_ref })
    expect Some(rift_input) = list.find(
      self.reference_inputs,
      fn(input) { assets.has_nft(input.output.value, rift_policy_id, rift_token_name) },
    )
    expect InlineDatum(rift_raw) = rift_input.output.datum
    expect rift_datum: RiftDatum = rift_raw
    and {
      list.length(
        list.filter(
          self.inputs,
          fn(input) {
            when input.output.address.payment_credential is {
              Script(_) -> True
              VerificationKey(_) -> False
            }
          },
        ),
      ) == 1,
      rift_input.output.address.payment_credential == Script(rift_policy_id),
      rift_datum.asset_id == rift_asset_id,
      rift_datum.state == Active,
      list.has(self.extra_signatories, beneficiary),
      list.any(
        self.outputs,
        fn(output) {
          output.address.payment_credential == VerificationKey(beneficiary)
            && output.value == own_input.output.value
        },
      ),
    }
  }

  else(_) {
    fail
  }
}

const rift_policy =
  #"00000000000000000000000000000000000000000000000000000000"
const rift_name = "rift-house-001"
const expected_asset_id = "RIFT-HOUSE-001"
const beneficiary =
  #"00000000000000000000000000000000000000000000000000000001"
const consumer_ref = OutputReference {
  transaction_id: #"0000000000000000000000000000000000000000000000000000000000000000",
  output_index: 0,
}
const rift_ref = OutputReference {
  transaction_id: #"1111111111111111111111111111111111111111111111111111111111111111",
  output_index: 0,
}

fn consumer_input() -> Input {
  Input {
    output_reference: consumer_ref,
    output: Output {
      address: address.from_script(rift_policy),
      value: assets.from_lovelace(2_000_000),
      datum: NoDatum,
      reference_script: None,
    },
  }
}

fn second_consumer_input() -> Input {
  Input {
    output_reference: OutputReference {
      transaction_id: #"3333333333333333333333333333333333333333333333333333333333333333",
      output_index: 0,
    },
    output: Output {
      address: address.from_script(rift_policy),
      value: assets.from_lovelace(2_000_000),
      datum: NoDatum,
      reference_script: None,
    },
  }
}

fn rift_input_with_wrong_address(state: AssetState) -> Input {
  Input {
    output_reference: rift_ref,
    output: Output {
      address: address.from_script(
        #"44444444444444444444444444444444444444444444444444444444",
      ),
      value: assets.merge(
        assets.from_lovelace(2_000_000),
        assets.from_asset(rift_policy, rift_name, 1),
      ),
      datum: InlineDatum(
        RiftDatum {
          asset_id: expected_asset_id,
          state,
          evidence_hash: "",
          requested_state: Active,
          confirmed: False,
          challenge_deadline: 0,
        },
      ),
      reference_script: None,
    },
  }
}

fn rift_input(state: AssetState, policy: PolicyId, name: AssetName) -> Input {
  Input {
    output_reference: rift_ref,
    output: Output {
      address: address.from_script(rift_policy),
      value: assets.merge(
        assets.from_lovelace(2_000_000),
        assets.from_asset(policy, name, 1),
      ),
      datum: InlineDatum(
        RiftDatum {
          asset_id: expected_asset_id,
          state,
          evidence_hash: "",
          requested_state: Active,
          confirmed: False,
          challenge_deadline: 0,
        },
      ),
      reference_script: None,
    },
  }
}

fn payout() -> Output {
  Output {
    address: address.from_verification_key(beneficiary),
    value: assets.from_lovelace(2_000_000),
    datum: NoDatum,
    reference_script: None,
  }
}

test release_accepts_authenticated_active_reference() {
  let tx = Transaction {
    ..placeholder,
    inputs: [consumer_input()],
    reference_inputs: [rift_input(Active, rift_policy, rift_name)],
    extra_signatories: [beneficiary],
    outputs: [payout()],
  }
  rift_credit_gate.spend(
    rift_policy,
    rift_name,
    expected_asset_id,
    beneficiary,
    None,
    Release,
    consumer_ref,
    tx,
  )
}

test release_rejects_under_review_reference() fail {
  let tx = Transaction {
    ..placeholder,
    inputs: [consumer_input()],
    reference_inputs: [rift_input(UnderReview, rift_policy, rift_name)],
    extra_signatories: [beneficiary],
    outputs: [payout()],
  }
  rift_credit_gate.spend(
    rift_policy,
    rift_name,
    expected_asset_id,
    beneficiary,
    None,
    Release,
    consumer_ref,
    tx,
  )
}

test release_rejects_impaired_reference() fail {
  let tx = Transaction {
    ..placeholder,
    inputs: [consumer_input()],
    reference_inputs: [rift_input(Impaired, rift_policy, rift_name)],
    extra_signatories: [beneficiary],
    outputs: [payout()],
  }
  rift_credit_gate.spend(
    rift_policy,
    rift_name,
    expected_asset_id,
    beneficiary,
    None,
    Release,
    consumer_ref,
    tx,
  )
}

test release_rejects_wrong_nft() fail {
  let wrong_policy =
    #"22222222222222222222222222222222222222222222222222222222"
  let tx = Transaction {
    ..placeholder,
    inputs: [consumer_input()],
    reference_inputs: [rift_input(Active, wrong_policy, rift_name)],
    extra_signatories: [beneficiary],
    outputs: [payout()],
  }
  rift_credit_gate.spend(
    rift_policy,
    rift_name,
    expected_asset_id,
    beneficiary,
    None,
    Release,
    consumer_ref,
    tx,
  )
}

test release_rejects_missing_reference() fail {
  let tx = Transaction {
    ..placeholder,
    inputs: [consumer_input()],
    reference_inputs: [],
    extra_signatories: [beneficiary],
    outputs: [payout()],
  }
  rift_credit_gate.spend(
    rift_policy,
    rift_name,
    expected_asset_id,
    beneficiary,
    None,
    Release,
    consumer_ref,
    tx,
  )
}

test release_rejects_without_beneficiary_signature() fail {
  let tx = Transaction {
    ..placeholder,
    inputs: [consumer_input()],
    reference_inputs: [rift_input(Active, rift_policy, rift_name)],
    extra_signatories: [],
    outputs: [payout()],
  }
  rift_credit_gate.spend(
    rift_policy,
    rift_name,
    expected_asset_id,
    beneficiary,
    None,
    Release,
    consumer_ref,
    tx,
  )
}

test release_rejects_multiple_gate_inputs() fail {
  let tx = Transaction {
    ..placeholder,
    inputs: [consumer_input(), second_consumer_input()],
    reference_inputs: [rift_input(Active, rift_policy, rift_name)],
    extra_signatories: [beneficiary],
    outputs: [payout()],
  }
  rift_credit_gate.spend(
    rift_policy,
    rift_name,
    expected_asset_id,
    beneficiary,
    None,
    Release,
    consumer_ref,
    tx,
  )
}

test release_rejects_reference_from_wrong_address() fail {
  let tx = Transaction {
    ..placeholder,
    inputs: [consumer_input()],
    reference_inputs: [rift_input_with_wrong_address(Active)],
    extra_signatories: [beneficiary],
    outputs: [payout()],
  }
  rift_credit_gate.spend(
    rift_policy,
    rift_name,
    expected_asset_id,
    beneficiary,
    None,
    Release,
    consumer_ref,
    tx,
  )
}
