// User-facing text for the independent verifier, in the two languages the
// site is published in, picked from the page's own `lang` attribute.
//
// This module is deliberately local to src/verify/: the verifier imports
// nothing from the application's own code, and a shared dictionary would be
// the first crack in that. It has no dependencies at all.
//
// Datum field names (asset_id, evidence_hash, challenge_deadline, ...) and
// state names stay in English in both languages: they are the literal names
// in rift.ak, and a reader checking the decoding by hand needs to see them
// spelled the way the validator spells them.

type Lang = "en" | "es";

const pick = (): Lang =>
  (typeof document !== "undefined" && document.documentElement.lang.startsWith("es") ? "es" : "en");

const EN = {
  verdictVerified: "Verified",
  verdictWarning: "Warning",
  verdictFailed: "Failed",

  stateActive: "ACTIVE",
  stateUnderReview: "UNDER REVIEW",
  stateImpaired: "IMPAIRED",
  effectActive: "Financial operation allowed",
  effectUnderReview: "Financial operation paused",
  effectImpaired: "Financial operation rejected",

  meaningActive: "Financial operation allowed.",
  meaningImpaired: "Financial operation rejected. Terminal in this version.",
  meaningConfirmed:
    "Financial operation refused. The quorum confirmed the claim; it can be finalized once the challenge deadline has passed.",
  meaningProposed:
    "Financial operation refused. The claim is proposed and not yet confirmed by the quorum.",
  recordedCaveat:
    "This is the state recorded on-chain by an authorized determination. It is not a verified physical condition of the asset.",

  stateUtxo: "State UTxO",
  txLookups: "Transaction lookups",
  thTransaction: "Transaction",
  thBlock: "Block",
  thSlot: "Slot",
  thValidContract: "valid_contract",
  thFees: "Fees (lovelace)",
  lookupFailed: (message: string) => `Lookup failed: ${message}`,
  notReported: "not reported",

  technical: "Decoded datum and raw CBOR",
  rawHint: "Raw inline datum (CBOR, hex), so the decoding above can be checked by hand:",
  empty: "(empty)",
  unset: "(unset)",
  unknownError: "Unknown error",

  copy: "Copy",
  copied: "Copied",
  copyManually: "Press Ctrl+C",
  copyLabel: (what: string) => `Copy ${what}`,
  txHashLabel: "transaction hash",

  readingLedger: "Reading the ledger...",
  didNotComplete: "The verification did not complete.",
  readAt: (endpoint: string, scanned: number, incomplete: boolean, when: string) =>
    `Endpoint: ${endpoint}. UTxOs read at this address: ${scanned}` +
    `${incomplete ? " (listing incomplete)" : ""}. Read at ${when}.`,

  errProvider: "Enter a Blockfrost preprod project id or a Blockfrost-compatible base URL.",
  errProviderUrl: "This URL is not valid.",
  errProviderShape: "A project id contains only letters and digits. For a URL, start with https://.",
  errAddress: "Enter a testnet address (it starts with addr_test1).",
  errUnit: "Enter the asset unit in hex: the 56-character policy id followed by the asset name.",
  errTxHashes: "Each transaction hash is 64 hex characters.",

  endpointCustom: "Custom endpoint (the URL you entered)",
  endpointBlockfrost: "Blockfrost preprod (cardano-preprod.blockfrost.io)",
  unexpectedShape: "The endpoint answered with an unexpected UTxO shape",
  noInlineDatum: "No inline datum present, so the state cannot be decoded.",

  summaryUnreadable: "The ledger could not be read.",
  summaryNotFound: "No live UTxO at this address holds this asset unit.",
  reasonNotFound: "Either it was never registered here, or the asset moved or was consumed.",
  summaryUndecodable: "The asset UTxO was found, but its state could not be decoded.",
  reasonNotNft: "That should not happen for a correctly functioning state NFT.",
  summaryPartial: "A state was read and decoded, but not everything checked out.",
  summaryOk:
    "Exactly one live UTxO at this address holds the unit, and its inline datum decodes as a RiftDatum.",
};

const ES: typeof EN = {
  verdictVerified: "Verificado",
  verdictWarning: "Advertencia",
  verdictFailed: "Fallido",

  stateActive: "ACTIVE",
  stateUnderReview: "UNDER REVIEW",
  stateImpaired: "IMPAIRED",
  effectActive: "Operación financiera permitida",
  effectUnderReview: "Operación financiera en pausa",
  effectImpaired: "Operación financiera rechazada",

  meaningActive: "Operación financiera permitida.",
  meaningImpaired: "Operación financiera rechazada. Terminal en esta versión.",
  meaningConfirmed:
    "Operación financiera rechazada. El quórum confirmó el reclamo; se puede finalizar una vez que venza el plazo de impugnación.",
  meaningProposed:
    "Operación financiera rechazada. El reclamo está propuesto y el quórum todavía no lo confirmó.",
  recordedCaveat:
    "Este es el estado registrado en la cadena por una determinación autorizada. No es una condición física verificada del activo.",

  stateUtxo: "UTxO de estado",
  txLookups: "Consulta de transacciones",
  thTransaction: "Transacción",
  thBlock: "Bloque",
  thSlot: "Slot",
  thValidContract: "valid_contract",
  thFees: "Comisión (lovelace)",
  lookupFailed: (message: string) => `Consulta fallida: ${message}`,
  notReported: "no informado",

  technical: "Datum decodificado y CBOR crudo",
  rawHint: "Datum inline crudo (CBOR, hex), para poder comprobar a mano la decodificación de arriba:",
  empty: "(vacío)",
  unset: "(sin fijar)",
  unknownError: "Error desconocido",

  copy: "Copiar",
  copied: "Copiado",
  copyManually: "Apretá Ctrl+C",
  copyLabel: (what: string) => `Copiar ${what}`,
  txHashLabel: "hash de transacción",

  readingLedger: "Leyendo el ledger...",
  didNotComplete: "La verificación no se completó.",
  readAt: (endpoint: string, scanned: number, incomplete: boolean, when: string) =>
    `Endpoint: ${endpoint}. UTxOs leídos en esta dirección: ${scanned}` +
    `${incomplete ? " (listado incompleto)" : ""}. Leído a las ${when}.`,

  errProvider: "Ingresá un project id de Blockfrost preprod o una URL base compatible con Blockfrost.",
  errProviderUrl: "Esta URL no es válida.",
  errProviderShape: "Un project id tiene solo letras y dígitos. Si es una URL, empezá con https://.",
  errAddress: "Ingresá una dirección de testnet (empieza con addr_test1).",
  errUnit: "Ingresá la unidad del activo en hex: el policy id de 56 caracteres seguido del nombre del activo.",
  errTxHashes: "Cada hash de transacción tiene 64 caracteres hexadecimales.",

  endpointCustom: "Endpoint propio (la URL que ingresaste)",
  endpointBlockfrost: "Blockfrost preprod (cardano-preprod.blockfrost.io)",
  unexpectedShape: "El endpoint respondió con una forma de UTxO inesperada",
  noInlineDatum: "No hay datum inline, así que el estado no se puede decodificar.",

  summaryUnreadable: "No se pudo leer el ledger.",
  summaryNotFound: "Ningún UTxO vivo en esta dirección contiene esta unidad del activo.",
  reasonNotFound: "O nunca se registró acá, o el activo se movió o fue consumido.",
  summaryUndecodable: "Se encontró el UTxO del activo, pero no se pudo decodificar su estado.",
  reasonNotNft: "Eso no debería pasar con un NFT de estado que funcione correctamente.",
  summaryPartial: "Se leyó y decodificó un estado, pero no todo dio bien.",
  summaryOk:
    "Exactamente un UTxO vivo en esta dirección contiene la unidad, y su datum inline decodifica como un RiftDatum.",
};

export const V = pick() === "es" ? ES : EN;
