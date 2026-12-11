import {
  applyParamsToScript,
  byteString,
  BuiltTx,
  guard,
  mConStr0,
  output,
  referenceInput,
  resolveScriptHash,
  spend,
  stringToHex,
  type NetworkInput,
  type UTxO,
  type TxWallet,
  TxBuilder,
  type PartEntry,
} from "@meshsdk/core";

import { bundledBlueprint, findValidator, type RiftProvider } from "./contract.js";

export type CreditGateParams = {
  riftPolicyId: string;
  riftTokenName: string;
  riftAssetId: string;
  beneficiaryKeyHash: string;
  beneficiaryAddress: string;
};

export type CreditGateInput = {
  provider: RiftProvider;
  wallet: TxWallet;
  network: NetworkInput;
};

export class CreditGateContract {
  private readonly builder: TxBuilder;
  private readonly code: string;
  private readonly wallet: TxWallet;

  constructor(input: CreditGateInput) {
    const evaluator = "evaluateTx" in input.provider
      ? (input.provider as unknown as import("@meshsdk/core").IEvaluator)
      : undefined;
    this.builder = new TxBuilder({
      network: input.network,
      provider: input.provider,
      ...(evaluator ? { evaluator } : {}),
    });
    this.wallet = input.wallet;
    if (bundledBlueprint === null) throw new Error("The bundled blueprint is unavailable.");
    this.code = findValidator(bundledBlueprint, "rift_credit_gate.spend");
  }

  getScripts(params: CreditGateParams) {
    const code = applyParamsToScript(this.code, [
      byteString(params.riftPolicyId),
      byteString(stringToHex(params.riftTokenName)),
      byteString(stringToHex(params.riftAssetId)),
      byteString(params.beneficiaryKeyHash),
    ], "JSON");
    const address = this.builder.scriptAddress({ code, version: "V3" });
    return { code, address, policyId: resolveScriptHash(code, "V3") };
  }

  deposit = async (
    params: CreditGateParams,
    value: UTxO["output"]["amount"],
  ): Promise<BuiltTx> => {
    const { address } = this.getScripts(params);
    return this.builder.build([
      output({ address, value, datum: { type: "inline", data: mConStr0([]) }, label: "creditGateEscrow" }),
    ], { payer: this.wallet });
  };

  release = async (
    params: CreditGateParams,
    consumerUtxo: UTxO,
    riftReferenceUtxo: UTxO,
  ): Promise<BuiltTx> => {
    const expectedUnit = params.riftPolicyId + stringToHex(params.riftTokenName);
    if (!riftReferenceUtxo.output.amount.some((asset) => asset.unit === expectedUnit && asset.quantity === "1")) {
      throw new Error("The reference input does not carry the configured RIFT NFT.");
    }
    const { code } = this.getScripts(params);
    const parts: PartEntry[] = [
      spend.plutus({
        utxo: consumerUtxo,
        script: { code, version: "V3" },
        redeemer: { data: mConStr0([]) },
        label: "creditGate",
      }),
      referenceInput({ utxo: riftReferenceUtxo, label: "riftState" }),
      output({
        address: params.beneficiaryAddress,
        value: consumerUtxo.output.amount,
        label: "beneficiaryPayout",
      }),
      guard.pubKey({ keyHash: params.beneficiaryKeyHash }),
    ];
    return this.builder.build(parts, { payer: this.wallet });
  };
}
