"use client";
import { useState } from "react";
import { Appointment } from "@/lib/calendar";
export default function VisitRow({
  visit: a,
  onRefresh,
  showDate = false,
}: {
  visit: Appointment;
  onRefresh?: () => void;
  showDate?: boolean;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function change(id: string, remove: boolean) {
    if (
      !confirm(
        remove
          ? "Delete this cancelled appointment?"
          : "Cancel this appointment?",
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(
        "/api/appointments/" + id,
        remove
          ? { method: "DELETE" }
          : {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ status: "cancelled" }),
            },
      );
      if (!response.ok) return setError((await response.json()).error);
      await onRefresh?.();
    } catch {
      setError("Could not confirm the change. Refresh your calendar.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="appointment_card">
      <div className="app_info">
        {error && <p role="alert">{error}</p>}
        {showDate && (
          <time className="visit_date">{a.appointmentDate.slice(0, 10)}</time>
        )}
        <strong>{a.appointmentName}</strong>
        <p>
          {a.appointmentStartTime} – {a.appointmentEndTime} · {a.doctorName}
        </p>
      </div>
      <span className={"status_badge " + a.status}>{a.status}</span>
      {onRefresh && a.status !== "completed" && (
        <button
          className="cancel_btn"
          disabled={busy}
          onClick={() => change(a.id, a.status === "cancelled")}
        >
          {a.status === "scheduled" ? "Cancel" : "Delete"}
        </button>
      )}
    </div>
  );
}
