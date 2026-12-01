import { useEffect, useState } from "react";
import { subscribeBusinessHours } from "../services/businessHoursService";
import { describeNextOpening, isShopOpen } from "../utils/businessHours";

// Live shop open/closed state. If the hours can't be loaded the shop counts as open; the server rules still apply.
export default function useShopOpen() {
  const [hours, setHours] = useState(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const unsubscribe = subscribeBusinessHours(setHours, (err) =>
      console.error("Failed to load business hours:", err)
    );
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => {
      unsubscribe();
      clearInterval(timer);
    };
  }, []);

  return {
    isOpen: isShopOpen(hours, now),
    nextOpening: describeNextOpening(hours, now),
  };
}
