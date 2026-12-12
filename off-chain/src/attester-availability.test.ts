import { describe, expect, it } from "vitest";

import {
  AttesterAvailabilityPlanner,
  type AvailabilityShift,
} from "./attester-availability.js";

const HOUR = 60 * 60 * 1000;

const shifts: AvailabilityShift[] = [
  {
    shiftId: "south-primary",
    professionalId: "inspector-south",
    region: "south",
    startsAt: 1_000,
    endsAt: 1_000 + HOUR,
    maxConcurrent: 1,
    priority: 1,
    relief: false,
    standbyPayCents: 10_000,
    interventionPayCents: 90_000,
  },
  {
    shiftId: "south-relief",
    professionalId: "inspector-relief",
    region: "south",
    startsAt: 1_000,
    endsAt: 1_000 + HOUR,
    maxConcurrent: 1,
    priority: 2,
    relief: true,
    standbyPayCents: 5_000,
    interventionPayCents: 90_000,
  },
  {
    shiftId: "south-primary-2",
    professionalId: "inspector-south-2",
    region: "south",
    startsAt: 1_000,
    endsAt: 1_000 + HOUR,
    maxConcurrent: 1,
    priority: 1,
    relief: false,
    standbyPayCents: 10_000,
    interventionPayCents: 90_000,
  },
];

const request = (incidentId: string, receivedAt = 2_000) => ({
  incidentId,
  assetId: `asset-${incidentId}`,
  region: "south",
  receivedAt,
  responseDeadlineAt: receivedAt + 15 * 60 * 1000,
});

describe("attester availability planner", () => {
  it("holds primary capacity, protects relief capacity, and reports overflow", () => {
    const planner = new AttesterAvailabilityPlanner(shifts, {
      missedResponseCreditCents: 25_000,
    });

    const first = planner.dispatchIncident(request("one"));
    const second = planner.dispatchIncident(request("two"));
    const third = planner.dispatchIncident(request("three"));

    expect(first.status).toBe("offered");
    expect(second.status).toBe("offered");
    expect(third.status).toBe("overflow");
    expect(first.offer?.shiftId).toBe("south-primary");
    expect(second.offer?.shiftId).toBe("south-primary-2");
  });

  it("deduplicates repeated incidents without reserving another slot", () => {
    const planner = new AttesterAvailabilityPlanner(shifts);
    const first = planner.dispatchIncident(request("same"));
    const retry = planner.dispatchIncident(request("same", 3_000));

    expect(retry).toEqual(first);
    expect(planner.snapshot().offers).toHaveLength(1);
  });

  it("reassigns to relief while preserving the original deadline", () => {
    const planner = new AttesterAvailabilityPlanner(shifts);
    const dispatched = planner.dispatchIncident(request("replace"));
    const reassigned = planner.reassign("replace", 3_000);
    const accepted = planner.acknowledge(reassigned.offer!.offerId, 4_000);

    expect(dispatched.offer?.shiftId).toBe("south-primary");
    expect(reassigned.offer?.shiftId).toBe("south-relief");
    expect(reassigned.offer?.expiresAt).toBe(request("replace").responseDeadlineAt);
    expect(accepted.status).toBe("acknowledged");
    expect(accepted.assignedShiftId).toBe("south-relief");
  });

  it("rejects a late acknowledgment and records a service credit", () => {
    const planner = new AttesterAvailabilityPlanner(shifts, {
      missedResponseCreditCents: 25_000,
    });
    const dispatched = planner.dispatchIncident(request("late"));
    const missed = planner.expireOffer(dispatched.offer!.offerId, 20_000);

    expect(missed.status).toBe("missed");
    expect(missed.serviceCreditCents).toBe(25_000);
    expect(() => planner.acknowledge(dispatched.offer!.offerId, 21_000)).toThrow(
      "offer is no longer active",
    );
  });

  it("accepts an acknowledgment exactly at the response deadline", () => {
    const planner = new AttesterAvailabilityPlanner(shifts);
    const dispatched = planner.dispatchIncident(request("boundary"));

    expect(planner.acknowledge(dispatched.offer!.offerId, request("boundary").responseDeadlineAt).status).toBe(
      "acknowledged",
    );
  });

  it("pays for completed work independently of the finding", () => {
    const planner = new AttesterAvailabilityPlanner(shifts);
    const dispatched = planner.dispatchIncident(request("clear"));
    const accepted = planner.acknowledge(dispatched.offer!.offerId, 3_000);
    const completed = planner.complete("clear", 4_000, "no_damage");

    expect(accepted.status).toBe("acknowledged");
    expect(completed.status).toBe("completed");
    expect(completed.finding).toBe("no_damage");
    expect(completed.interventionPayCents).toBe(90_000);
    expect(planner.performance("inspector-south")).toMatchObject({
      completed: 1,
      missedOffers: 0,
      interventionPayCents: 90_000,
    });
  });

  it("rejects overlapping shifts for one professional", () => {
    expect(
      () =>
        new AttesterAvailabilityPlanner([
          shifts[0],
          { ...shifts[0], shiftId: "overlap", startsAt: 2_000 },
        ]),
    ).toThrow("overlapping shifts");
  });

  it("produces the same assignments when the roster order changes", () => {
    const first = new AttesterAvailabilityPlanner(shifts).dispatchIncident(request("stable"));
    const second = new AttesterAvailabilityPlanner([...shifts].reverse()).dispatchIncident(
      request("stable"),
    );

    expect(second.offer?.shiftId).toBe(first.offer?.shiftId);
  });
});
