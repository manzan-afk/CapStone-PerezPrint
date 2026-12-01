import { getOrderPaymentStatus } from "../utils/orderStatus";
import "./OrderStatusTracker.css";

const STEPS = ["Placed", "Paid", "Printing", "Ready", "Picked Up"];

// Highest step the order has reached (1-based). Order status and payment are tracked independently.
function getReachedStep(order) {
  const status = order.status || "placed";
  if (status === "completed") return STEPS.length;
  if (status === "ready") return 4;
  if (status === "printing") return 3;
  return getOrderPaymentStatus(order) === "verified" ? 2 : 1;
}

export default function OrderStatusTracker({ order }) {
  if (order.status === "cancelled") return null;

  const reached = getReachedStep(order);
  const finished = reached === STEPS.length;
  const needsAttention = order.status === "needs_revision";

  return (
    <ol className="status-tracker" aria-label="Order progress">
      {STEPS.map((label, index) => {
        const number = index + 1;
        const state = number < reached || finished ? "done" : number === reached ? "current" : "upcoming";
        const warn = needsAttention && state === "current";

        return (
          <li
            key={label}
            className={`status-tracker__step status-tracker__step--${state}${warn ? " status-tracker__step--warn" : ""}`}
            aria-current={state === "current" ? "step" : undefined}
          >
            <span className="status-tracker__dot">{state === "done" ? "✓" : number}</span>
            <span className="status-tracker__label">{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
