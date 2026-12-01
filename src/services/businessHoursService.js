import { doc, getDoc, onSnapshot, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase-config";
import { normalizeBusinessHours } from "../utils/businessHours";

const BUSINESS_HOURS_REF = () => doc(db, "settings", "businessHours");

// Returns the saved hours, or null when none were saved (the shop is then always open).
export async function getBusinessHours() {
  const snapshot = await getDoc(BUSINESS_HOURS_REF());
  return snapshot.exists() ? normalizeBusinessHours(snapshot.data()) : null;
}

export function subscribeBusinessHours(onHours, onError) {
  return onSnapshot(
    BUSINESS_HOURS_REF(),
    (snapshot) => onHours(snapshot.exists() ? normalizeBusinessHours(snapshot.data()) : null),
    onError
  );
}

// Admin only (enforced by firestore.rules)
export function saveBusinessHours({ enabled, days }) {
  return setDoc(BUSINESS_HOURS_REF(), {
    enabled: Boolean(enabled),
    days,
    updatedAt: serverTimestamp(),
  });
}
