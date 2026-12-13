import {
  AttesterAvailabilityPlanner,
  type AvailabilityShift,
} from "./attester-availability.js";

const shifts: AvailabilityShift[] = [
  {
    shiftId: "south-primary",
    professionalId: "inspector-south",
    region: "south",
    startsAt: 1_000,
    endsAt: 3_601_000,
    maxConcurrent: 1,
    priority: 1,
    relief: false,
    standbyPayCents: 10_000,
    interventionPayCents: 90_000,
  },
  {
    shiftId: "south-primary-2",
    professionalId: "inspector-south-2",
    region: "south",
    startsAt: 1_000,
    endsAt: 3_601_000,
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
    endsAt: 3_601_000,
    maxConcurrent: 1,
    priority: 2,
    relief: true,
    standbyPayCents: 5_000,
    interventionPayCents: 90_000,
  },
];

const request = (incidentId: string) => ({
  incidentId,
  assetId: `asset-${incidentId}`,
  region: "south",
  receivedAt: 2_000,
  responseDeadlineAt: 902_000,
});

const planner = new AttesterAvailabilityPlanner(shifts, {
  missedResponseCreditCents: 25_000,
});

planner.dispatchIncident(request("incident-1"));
planner.dispatchIncident(request("incident-2"));
planner.dispatchIncident(request("incident-3"));

const first = planner.acknowledge("incident-1:1", 3_000);
const reassigned = planner.reassign("incident-2", 300_000);
const relief = planner.acknowledge(reassigned.offer!.offerId, 301_000);
const completed = planner.complete("incident-1", 600_000, "no_damage");

console.log(JSON.stringify({
  scenario: "regional-attester-availability",
  guarantee: "deterministic-off-chain-planner",
  steps: {
    firstAcknowledgedBy: first.assignedShiftId,
    secondReassignedTo: relief.assignedShiftId,
    thirdStatus: planner.snapshot().cases.find((record) => record.request.incidentId === "incident-3")?.status,
    completedFinding: completed.finding,
  },
  cases: planner.snapshot().cases,
  performance: [
    planner.performance("inspector-south"),
    planner.performance("inspector-south-2"),
    planner.performance("inspector-relief"),
  ],
}, null, 2));
