/**
 * Deterministic off-chain planning for professional attester coverage.
 *
 * This module does not authorize an asset determination and does not change
 * the rift_asset validator. It records operational availability around it.
 * Monetary values are integer cents and all times are epoch milliseconds.
 */

export type AvailabilityFinding = "impaired" | "no_damage" | "inconclusive";
export type OfferStatus = "offered" | "acknowledged" | "reassigned" | "missed";
export type IncidentStatus = "offered" | "acknowledged" | "completed" | "missed" | "overflow";

export type AvailabilityShift = {
  shiftId: string;
  professionalId: string;
  region: string;
  startsAt: number;
  endsAt: number;
  maxConcurrent: number;
  priority: number;
  relief: boolean;
  standbyPayCents: number;
  interventionPayCents: number;
};

export type IncidentRequest = {
  incidentId: string;
  assetId: string;
  region: string;
  receivedAt: number;
  responseDeadlineAt: number;
};

export type AvailabilityOffer = {
  offerId: string;
  incidentId: string;
  shiftId: string;
  offeredAt: number;
  expiresAt: number;
  status: OfferStatus;
};

export type AvailabilityCase = {
  request: IncidentRequest;
  status: IncidentStatus;
  offers: AvailabilityOffer[];
  offer?: AvailabilityOffer;
  assignedShiftId?: string;
  acknowledgedAt?: number;
  completedAt?: number;
  finding?: AvailabilityFinding;
  serviceCreditCents: number;
  interventionPayCents: number;
};

export type AvailabilityPerformance = {
  professionalId: string;
  shifts: number;
  standbyPayCents: number;
  acknowledged: number;
  missedOffers: number;
  completed: number;
  interventionPayCents: number;
};

type PlannerOptions = {
  missedResponseCreditCents?: number;
};

type AvailabilitySnapshot = {
  cases: AvailabilityCase[];
  offers: AvailabilityOffer[];
};

function requireText(value: string, name: string): void {
  if (!value.trim()) throw new Error(`${name} must not be empty`);
}

function requireInteger(value: number, name: string, minimum = 0): void {
  if (!Number.isInteger(value) || value < minimum) {
    throw new Error(`${name} must be an integer >= ${minimum}`);
  }
}

function overlaps(firstStart: number, firstEnd: number, secondStart: number, secondEnd: number): boolean {
  return firstStart < secondEnd && secondStart < firstEnd;
}

export class AttesterAvailabilityPlanner {
  private readonly shifts: AvailabilityShift[];
  private readonly cases = new Map<string, AvailabilityCase>();
  private readonly offerIndex = new Map<string, AvailabilityOffer>();
  private readonly reservedSlots = new Map<string, number>();
  private readonly missedResponseCreditCents: number;

  constructor(shifts: readonly AvailabilityShift[], options: PlannerOptions = {}) {
    this.missedResponseCreditCents = options.missedResponseCreditCents ?? 0;
    requireInteger(this.missedResponseCreditCents, "missedResponseCreditCents");

    const sorted = [...shifts].sort((left, right) => left.shiftId.localeCompare(right.shiftId));
    const ids = new Set<string>();
    for (const shift of sorted) {
      requireText(shift.shiftId, "shiftId");
      requireText(shift.professionalId, "professionalId");
      requireText(shift.region, "region");
      requireInteger(shift.startsAt, "startsAt");
      requireInteger(shift.endsAt, "endsAt");
      requireInteger(shift.maxConcurrent, "maxConcurrent", 1);
      requireInteger(shift.priority, "priority");
      requireInteger(shift.standbyPayCents, "standbyPayCents");
      requireInteger(shift.interventionPayCents, "interventionPayCents");
      if (shift.endsAt <= shift.startsAt) throw new Error("shift must end after it starts");
      if (ids.has(shift.shiftId)) throw new Error(`duplicate shift ${shift.shiftId}`);
      ids.add(shift.shiftId);
    }
    for (let left = 0; left < sorted.length; left += 1) {
      for (let right = left + 1; right < sorted.length; right += 1) {
        const first = sorted[left];
        const second = sorted[right];
        if (
          first.professionalId === second.professionalId &&
          overlaps(first.startsAt, first.endsAt, second.startsAt, second.endsAt)
        ) {
          throw new Error(`overlapping shifts for ${first.professionalId}`);
        }
      }
    }
    this.shifts = sorted;
    for (const shift of sorted) this.reservedSlots.set(shift.shiftId, 0);
  }

  dispatchIncident(request: IncidentRequest): AvailabilityCase {
    const existing = this.cases.get(request.incidentId);
    if (existing) return this.copyCase(existing);
    this.validateRequest(request);
    const available = this.candidates(request, false);
    const record: AvailabilityCase = {
      request: { ...request },
      status: available.length > 0 ? "offered" : "overflow",
      offers: [],
      serviceCreditCents: 0,
      interventionPayCents: 0,
    };
    this.cases.set(request.incidentId, record);
    if (available.length > 0) this.createOffer(record, available[0], request.receivedAt);
    return this.copyCase(record);
  }

  reassign(incidentId: string, at: number): AvailabilityCase {
    const record = this.requireCase(incidentId);
    requireInteger(at, "at");
    const current = this.currentOffer(record);
    if (!current || record.status !== "offered") throw new Error("incident has no active offer");
    if (at > record.request.responseDeadlineAt) return this.expireOffer(current.offerId, at);
    current.status = "reassigned";
    this.release(current.shiftId);
    const available = this.candidates(record.request, true).sort((left, right) => {
      if (left.relief !== right.relief) return left.relief ? -1 : 1;
      return left.priority - right.priority || left.shiftId.localeCompare(right.shiftId);
    }).filter(
      (shift) => !record.offers.some((offer) => offer.shiftId === shift.shiftId),
    );
    if (available.length === 0) {
      record.status = "overflow";
      return this.copyCase(record);
    }
    this.createOffer(record, available[0], at);
    return this.copyCase(record);
  }

  acknowledge(offerId: string, at: number): AvailabilityCase {
    const offer = this.requireOffer(offerId);
    const record = this.requireCase(offer.incidentId);
    requireInteger(at, "at");
    if (offer.status !== "offered" || this.currentOffer(record)?.offerId !== offerId) {
      throw new Error("offer is no longer active");
    }
    if (at > offer.expiresAt) return this.expireOffer(offerId, at);
    offer.status = "acknowledged";
    record.status = "acknowledged";
    record.assignedShiftId = offer.shiftId;
    record.acknowledgedAt = at;
    return this.copyCase(record);
  }

  expireOffer(offerId: string, at: number): AvailabilityCase {
    const offer = this.requireOffer(offerId);
    const record = this.requireCase(offer.incidentId);
    requireInteger(at, "at");
    if (offer.status !== "offered" || this.currentOffer(record)?.offerId !== offerId) {
      throw new Error("offer is no longer active");
    }
    offer.status = "missed";
    this.release(offer.shiftId);
    record.status = "missed";
    record.serviceCreditCents = this.missedResponseCreditCents;
    return this.copyCase(record);
  }

  complete(incidentId: string, at: number, finding: AvailabilityFinding): AvailabilityCase {
    const record = this.requireCase(incidentId);
    requireInteger(at, "at");
    if (record.status !== "acknowledged" || !record.assignedShiftId) {
      throw new Error("incident must be acknowledged before completion");
    }
    const shift = this.shift(record.assignedShiftId);
    record.status = "completed";
    record.completedAt = at;
    record.finding = finding;
    record.interventionPayCents = shift.interventionPayCents;
    this.release(shift.shiftId);
    return this.copyCase(record);
  }

  performance(professionalId: string): AvailabilityPerformance {
    const professionalShifts = this.shifts.filter((shift) => shift.professionalId === professionalId);
    const professionalShiftIds = new Set(professionalShifts.map((shift) => shift.shiftId));
    const cases = [...this.cases.values()];
    return {
      professionalId,
      shifts: professionalShifts.length,
      standbyPayCents: professionalShifts.reduce((sum, shift) => sum + shift.standbyPayCents, 0),
      acknowledged: cases.filter((record) => record.assignedShiftId && professionalShiftIds.has(record.assignedShiftId)).length,
      missedOffers: cases.flatMap((record) => record.offers).filter(
        (offer) => offer.status === "missed" && professionalShiftIds.has(offer.shiftId),
      ).length,
      completed: cases.filter((record) => record.assignedShiftId && professionalShiftIds.has(record.assignedShiftId) && record.status === "completed").length,
      interventionPayCents: cases.reduce(
        (sum, record) => sum + (record.assignedShiftId && professionalShiftIds.has(record.assignedShiftId) ? record.interventionPayCents : 0),
        0,
      ),
    };
  }

  snapshot(): AvailabilitySnapshot {
    return {
      cases: [...this.cases.values()].sort((left, right) => left.request.incidentId.localeCompare(right.request.incidentId)).map((record) => this.copyCase(record)),
      offers: [...this.offerIndex.values()].sort((left, right) => left.offerId.localeCompare(right.offerId)).map((offer) => ({ ...offer })),
    };
  }

  private validateRequest(request: IncidentRequest): void {
    requireText(request.incidentId, "incidentId");
    requireText(request.assetId, "assetId");
    requireText(request.region, "region");
    requireInteger(request.receivedAt, "receivedAt");
    requireInteger(request.responseDeadlineAt, "responseDeadlineAt");
    if (request.responseDeadlineAt < request.receivedAt) throw new Error("response deadline precedes receipt");
  }

  private candidates(request: IncidentRequest, includeRelief: boolean): AvailabilityShift[] {
    return this.shifts.filter((shift) =>
      shift.region === request.region &&
      request.receivedAt >= shift.startsAt &&
      request.receivedAt < shift.endsAt &&
      (includeRelief || !shift.relief) &&
      (this.reservedSlots.get(shift.shiftId) ?? 0) < shift.maxConcurrent,
    );
  }

  private createOffer(record: AvailabilityCase, shift: AvailabilityShift, at: number): void {
    const offer: AvailabilityOffer = {
      offerId: `${record.request.incidentId}:${record.offers.length + 1}`,
      incidentId: record.request.incidentId,
      shiftId: shift.shiftId,
      offeredAt: at,
      expiresAt: record.request.responseDeadlineAt,
      status: "offered",
    };
    record.offers.push(offer);
    this.offerIndex.set(offer.offerId, offer);
    this.reservedSlots.set(shift.shiftId, (this.reservedSlots.get(shift.shiftId) ?? 0) + 1);
  }

  private currentOffer(record: AvailabilityCase): AvailabilityOffer | undefined {
    return [...record.offers].reverse().find((offer) => offer.status === "offered");
  }

  private release(shiftId: string): void {
    const current = this.reservedSlots.get(shiftId) ?? 0;
    this.reservedSlots.set(shiftId, Math.max(0, current - 1));
  }

  private requireCase(incidentId: string): AvailabilityCase {
    const record = this.cases.get(incidentId);
    if (!record) throw new Error(`unknown incident ${incidentId}`);
    return record;
  }

  private requireOffer(offerId: string): AvailabilityOffer {
    const offer = this.offerIndex.get(offerId);
    if (!offer) throw new Error(`unknown offer ${offerId}`);
    return offer;
  }

  private shift(shiftId: string): AvailabilityShift {
    const shift = this.shifts.find((candidate) => candidate.shiftId === shiftId);
    if (!shift) throw new Error(`unknown shift ${shiftId}`);
    return shift;
  }

  private copyCase(record: AvailabilityCase): AvailabilityCase {
    const offers = record.offers.map((offer) => ({ ...offer }));
    const activeOffer = offers.find((offer) => offer.status === "offered");
    return {
      ...record,
      request: { ...record.request },
      offers,
      ...(activeOffer ? { offer: activeOffer } : {}),
    };
  }
}
