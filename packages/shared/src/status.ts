import type { ActorRole, RequestStatus } from "./schemas/index.js";

export class InvalidTransitionError extends Error {
  readonly code = "INVALID_TRANSITION" as const;
  readonly httpStatus = 409;
  readonly from: RequestStatus;
  readonly to: RequestStatus;
  readonly actor: ActorRole;

  constructor(from: RequestStatus, to: RequestStatus, actor: ActorRole) {
    super(
      `Không thể chuyển trạng thái từ ${from} sang ${to} với quyền ${actor}.`,
    );
    this.name = "InvalidTransitionError";
    this.from = from;
    this.to = to;
    this.actor = actor;
  }
}

type TransitionRule = {
  to: RequestStatus;
  actors: readonly ActorRole[];
};

const ALLOWED_TRANSITIONS: Record<RequestStatus, readonly TransitionRule[]> = {
  CHATTING: [
    { to: "PENDING_EMAIL", actors: ["customer"] },
    { to: "EXPIRED", actors: ["system"] },
  ],
  PENDING_EMAIL: [
    { to: "CONFIRMED", actors: ["customer"] },
    { to: "EXPIRED", actors: ["system"] },
  ],
  CONFIRMED: [
    { to: "NEED_INFO", actors: ["admin"] },
    { to: "QUOTED", actors: ["admin"] },
    { to: "REJECTED", actors: ["admin"] },
  ],
  NEED_INFO: [
    { to: "CONFIRMED", actors: ["customer"] },
    { to: "REJECTED", actors: ["admin"] },
    { to: "EXPIRED", actors: ["system"] },
  ],
  QUOTED: [
    { to: "QUOTE_ACCEPTED", actors: ["customer"] },
    { to: "REJECTED", actors: ["customer", "admin"] },
  ],
  QUOTE_ACCEPTED: [
    { to: "IN_PROGRESS", actors: ["admin"] },
    { to: "PAUSED", actors: ["system", "admin"] },
  ],
  IN_PROGRESS: [
    { to: "DEMO", actors: ["admin"] },
    { to: "PAUSED", actors: ["system", "admin"] },
  ],
  DEMO: [
    { to: "DEMO", actors: ["admin"] },
    { to: "ACCEPTED_UNPAID", actors: ["customer"] },
    { to: "PAUSED", actors: ["system", "admin"] },
  ],
  ACCEPTED_UNPAID: [
    { to: "DELIVERED", actors: ["admin"] },
    { to: "DEMO", actors: ["admin"] },
  ],
  PAUSED: [
    { to: "QUOTE_ACCEPTED", actors: ["customer", "admin"] },
    { to: "IN_PROGRESS", actors: ["customer", "admin"] },
    { to: "DEMO", actors: ["customer", "admin"] },
    { to: "EXPIRED", actors: ["system"] },
  ],
  DELIVERED: [],
  REJECTED: [],
  EXPIRED: [],
};

export function canTransition(
  from: RequestStatus,
  to: RequestStatus,
  actor: ActorRole,
): boolean {
  const rules = ALLOWED_TRANSITIONS[from];
  return rules.some((rule) => rule.to === to && rule.actors.includes(actor));
}

export function transition(
  from: RequestStatus,
  to: RequestStatus,
  actor: ActorRole,
): RequestStatus {
  if (!canTransition(from, to, actor)) {
    throw new InvalidTransitionError(from, to, actor);
  }
  return to;
}
