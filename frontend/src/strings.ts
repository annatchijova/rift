// User-facing text for the product demo, in the two languages the site is
// published in. The page's own `lang` attribute picks the set, so a Spanish
// page never shows an English status line and no runtime switch is needed.
//
// Only prose lives here. State names (Active, UnderReview, Impaired),
// redeemer names and every identifier stay in English in both languages:
// they are literal on-chain values, and translating them would make a
// reader's search against the explorer fail.

type Lang = "en" | "es";

const pick = (): Lang =>
  (typeof document !== "undefined" && document.documentElement.lang.startsWith("es") ? "es" : "en");

const EN = {
  stateActive: "ACTIVE · Withdrawals enabled",
  stateUnderReview: "UNDER_REVIEW · Withdrawals paused",
  stateImpaired: "IMPAIRED · Withdrawals blocked",

  eligibilityAllowed: "Allowed",
  eligibilityPaused: "Paused",
  eligibilityRejected: "Rejected",
  eligibilityUnknown: "Unknown",

  phaseAwaiting: "Awaiting signature",
  phaseSubmitted: "Submitted",
  phaseConfirmed: "Confirmed",
  phaseRejected: "Rejected",
  phaseUnknown: "Unknown",

  ctxNetworkUnverified: "Preprod (provider not verified)",
  ctxNetworkVerified: "Preprod (verified)",
  ctxWalletNone: "Not connected",
  ctxStateUnread: "Not read yet",
  ctxNoTx: "None in this session",
  ctxUnnamed: "(unnamed)",

  awaitingRead: "Awaiting ledger read",
  readingLedger: "Reading the ledger…",
  assetNotFound: "Asset not found",
  readUnavailable: "Ledger read unavailable",

  providerUnverified: "Provider network: not verified",
  providerPreprod: "Provider network: Cardano Preprod",

  notConnected: "Not connected.",
  connecting: "Connecting to Lace...",
  connectedAs: (address: string) => `Connected as ${address}`,
  connectedInfo: (address: string, keyHash: string) =>
    `Connected: ${address}\nYour key hash: ${keyHash}`,
  walletShort: (address: string) => `Lace ${address.slice(0, 12)}…${address.slice(-6)}`,
  needProjectId: "Enter a Blockfrost project id or a Demeter port URL first.",
  notPreprod: "The provider is not Cardano Preprod (network_magic must be 1).",
  needTestnetWallet: "Connect a Cardano testnet wallet for Preprod.",
  connectFirst: "Connect the wallet first.",
  reconnectProvider: "Connect to verify the provider.",
  reloadInstance: "Load the updated asset instance.",

  challengerHex: "Enter a 56-character lowercase hex key hash for each challenger.",
  challengerDistinct: "Use distinct challenger keys separate from the attesters.",
  challengerThreshold: "Choose a challenger threshold between 1 and the number of challengers.",

  scriptInfo: (address: string, policyId: string) =>
    `Script address: ${address}\nPolicy ID: ${policyId}`,
  networkScriptInfo: (address: string, policyId: string) =>
    `Provider network: Cardano Preprod\nScript address: ${address}\nPolicy ID: ${policyId}`,
  noAssetUtxoForParams: "No asset UTxO found for these instance parameters.",
  noAssetUtxo: "No asset UTxO found -- register first.",
  noRiftUtxo: "No RIFT asset UTxO found -- register first.",
  noEscrowUtxo: "No escrow UTxO found -- deposit first.",
  currentState: (detail: string) => `Current state: ${detail}`,

  building: (label: string) => `Building ${label}...`,
  submitted: (label: string, txHash: string) => `${label} submitted: ${txHash}`,

  // Operation labels. These name the action in the log and in the status
  // line, so they are prose, not redeemer identifiers -- the redeemer names
  // themselves (ProposeAttestation, QuorumConfirm, ...) are never translated.
  opRegister: "register",
  opFinancial: "financial operation",
  opPropose: "propose attestation",
  opConfirm: "quorum confirm",
  opDispute: "dispute",
  opFinalize: "finalize transition",
  opDeposit: "deposit escrow",
  opRelease: "release escrow",
  submittedNote: "Accepted by the wallet and sent. Not yet seen in a block.",
  unknownNote:
    "Not reported in a block within three minutes. It may still confirm, or it may have been dropped -- check it with the independent verifier.",
  lastTx: (label: string, txHash: string) => `${label}: ${txHash.slice(0, 8)}…`,

  noWindow: "No confirmed challenge window",
  windowElapsed: "Challenge window elapsed",
  remaining: (h: number, m: number, s: number) => `${h}h ${m}m ${s}s remaining`,
};

const ES: typeof EN = {
  stateActive: "ACTIVE · Retiros habilitados",
  stateUnderReview: "UNDER_REVIEW · Retiros en pausa",
  stateImpaired: "IMPAIRED · Retiros bloqueados",

  eligibilityAllowed: "Permitida",
  eligibilityPaused: "En pausa",
  eligibilityRejected: "Rechazada",
  eligibilityUnknown: "Desconocida",

  phaseAwaiting: "Esperando firma",
  phaseSubmitted: "Enviada",
  phaseConfirmed: "Confirmada",
  phaseRejected: "Rechazada",
  phaseUnknown: "Desconocida",

  ctxNetworkUnverified: "Preprod (proveedor no verificado)",
  ctxNetworkVerified: "Preprod (verificado)",
  ctxWalletNone: "Sin conectar",
  ctxStateUnread: "Sin leer todavía",
  ctxNoTx: "Ninguna en esta sesión",
  ctxUnnamed: "(sin nombre)",

  awaitingRead: "Esperando lectura del ledger",
  readingLedger: "Leyendo el ledger…",
  assetNotFound: "Activo no encontrado",
  readUnavailable: "Lectura del ledger no disponible",

  providerUnverified: "Red del proveedor: sin verificar",
  providerPreprod: "Red del proveedor: Cardano Preprod",

  notConnected: "Sin conectar.",
  connecting: "Conectando con Lace...",
  connectedAs: (address: string) => `Conectado como ${address}`,
  connectedInfo: (address: string, keyHash: string) =>
    `Conectado: ${address}\nTu key hash: ${keyHash}`,
  walletShort: (address: string) => `Lace ${address.slice(0, 12)}…${address.slice(-6)}`,
  needProjectId: "Primero ingresá un project id de Blockfrost o una URL de puerto de Demeter.",
  notPreprod: "El proveedor no es Cardano Preprod (network_magic tiene que ser 1).",
  needTestnetWallet: "Conectá una wallet de testnet de Cardano para Preprod.",
  connectFirst: "Conectá la wallet primero.",
  reconnectProvider: "Conectate para verificar el proveedor.",
  reloadInstance: "Cargá la instancia del activo actualizada.",

  challengerHex: "Ingresá un key hash hexadecimal en minúsculas de 56 caracteres por cada impugnador.",
  challengerDistinct: "Usá claves de impugnador distintas y separadas de las de los attestadores.",
  challengerThreshold: "Elegí un umbral de impugnadores entre 1 y la cantidad de impugnadores.",

  scriptInfo: (address: string, policyId: string) =>
    `Dirección del script: ${address}\nPolicy ID: ${policyId}`,
  networkScriptInfo: (address: string, policyId: string) =>
    `Red del proveedor: Cardano Preprod\nDirección del script: ${address}\nPolicy ID: ${policyId}`,
  noAssetUtxoForParams: "No se encontró el UTxO del activo para estos parámetros de instancia.",
  noAssetUtxo: "No se encontró el UTxO del activo -- registralo primero.",
  noRiftUtxo: "No se encontró el UTxO del activo RIFT -- registralo primero.",
  noEscrowUtxo: "No se encontró el UTxO del escrow -- depositá primero.",
  currentState: (detail: string) => `Estado actual: ${detail}`,

  // Phrased so the label can be any noun: "registro enviada" would not agree.
  building: (label: string) => `Construyendo: ${label}...`,
  submitted: (label: string, txHash: string) => `Transacción enviada (${label}): ${txHash}`,

  opRegister: "registro",
  opFinancial: "operación financiera",
  opPropose: "propuesta de attestación",
  opConfirm: "confirmación de quórum",
  opDispute: "impugnación",
  opFinalize: "finalización de la transición",
  opDeposit: "depósito en escrow",
  opRelease: "liberación del escrow",
  submittedNote: "Aceptada por la wallet y enviada. Todavía no aparece en un bloque.",
  unknownNote:
    "No fue reportada en un bloque en tres minutos. Puede confirmarse todavía, o puede haber sido descartada -- comprobala con el verificador independiente.",
  lastTx: (label: string, txHash: string) => `${label}: ${txHash.slice(0, 8)}…`,

  noWindow: "Sin ventana de impugnación confirmada",
  windowElapsed: "Ventana de impugnación vencida",
  remaining: (h: number, m: number, s: number) => `faltan ${h}h ${m}m ${s}s`,
};

export const S = pick() === "es" ? ES : EN;
