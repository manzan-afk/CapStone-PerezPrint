import { useState, useEffect } from "react";
import { getBusinessHours, saveBusinessHours } from "../services/businessHoursService";
import {
  DAYS,
  defaultBusinessHours,
  minutesToTimeInput,
  timeInputToMinutes,
} from "../utils/businessHours";
import "./CustomerPayments.css";
import "./BusinessHours.css";

export default function BusinessHours() {
  const [loading, setLoading] = useState(true);
  const [hours, setHours] = useState(defaultBusinessHours);
  const [status, setStatus] = useState({ text: "", type: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getBusinessHours()
      .then((saved) => {
        if (!cancelled && saved) setHours(saved);
      })
      .catch((err) => {
        console.error("Failed to load business hours:", err);
        if (!cancelled) setStatus({ text: "Failed to load business hours.", type: "error" });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function updateDay(key, changes) {
    setStatus({ text: "", type: "" });
    setHours((previous) => ({
      ...previous,
      days: { ...previous.days, [key]: { ...previous.days[key], ...changes } },
    }));
  }

  function updateTime(key, field, value) {
    const minutes = timeInputToMinutes(value);
    if (minutes !== null) updateDay(key, { [field]: minutes });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus({ text: "", type: "" });

    const invalid = DAYS.find(({ key }) => {
      const day = hours.days[key];
      return day.open && day.end <= day.start;
    });
    if (invalid) {
      setStatus({
        text: `${invalid.label}: closing time must be later than opening time.`,
        type: "error",
      });
      return;
    }

    setSaving(true);
    try {
      await saveBusinessHours(hours);
      setStatus({ text: "Business hours saved.", type: "success" });
    } catch (err) {
      console.error("Failed to save business hours:", err);
      setStatus({
        text:
          err.code === "permission-denied"
            ? "Only an admin can change business hours."
            : err.message || "Failed to save business hours.",
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="dashboard-content">Loading business hours...</div>;
  }

  return (
    <div className="dashboard-content cpay">
      <section className="cpay-card bizhours">
        <header className="cpay-card__header">
          <h3>Business hours</h3>
          <p>Customers can only place orders during these hours (Philippine Time).</p>
        </header>

        {status.text && (
          <div className={`cpay-status cpay-status--${status.type}`} role="status">
            {status.text}
          </div>
        )}

        <form className="cpay-form" onSubmit={handleSubmit} noValidate>
          <label className="bizhours__enable">
            <input
              type="checkbox"
              checked={hours.enabled}
              onChange={(event) => {
                setStatus({ text: "", type: "" });
                setHours((previous) => ({ ...previous, enabled: event.target.checked }));
              }}
            />
            <span>
              Only accept orders during business hours
              <small>When off, customers can order at any time.</small>
            </span>
          </label>

          <div className={`bizhours__days${hours.enabled ? "" : " bizhours__days--off"}`}>
            {DAYS.map(({ key, label }) => {
              const day = hours.days[key];
              return (
                <div key={key} className="bizhours__row">
                  <label className="bizhours__day">
                    <input
                      type="checkbox"
                      checked={day.open}
                      onChange={(event) => updateDay(key, { open: event.target.checked })}
                      disabled={!hours.enabled}
                    />
                    <span>{label}</span>
                  </label>

                  {day.open ? (
                    <div className="bizhours__times">
                      <input
                        type="time"
                        className="cpay-input"
                        aria-label={`${label} opening time`}
                        value={minutesToTimeInput(day.start)}
                        onChange={(event) => updateTime(key, "start", event.target.value)}
                        disabled={!hours.enabled}
                      />
                      <span>to</span>
                      <input
                        type="time"
                        className="cpay-input"
                        aria-label={`${label} closing time`}
                        value={minutesToTimeInput(day.end)}
                        onChange={(event) => updateTime(key, "end", event.target.value)}
                        disabled={!hours.enabled}
                      />
                    </div>
                  ) : (
                    <span className="bizhours__closed">Closed</span>
                  )}
                </div>
              );
            })}
          </div>

          <button type="submit" className="cpay-submit" disabled={saving}>
            {saving ? "Saving..." : "Save business hours"}
          </button>
        </form>
      </section>
    </div>
  );
}
