"use client";
import { useState, useEffect } from "react";
import Dialog from "./Dialog";
type Doctor = { id: string; name: string | null; specialty: string | null };
export default function AppointmentModal({
  date,
  onCreated,
  onClose,
}: {
  date: string;
  onCreated: (date: string) => void;
  onClose: () => void;
}) {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/doctors", {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error();
        const rows = await response.json();
        setDoctors(rows);
        if (!rows.length) setError("No doctors available.");
      } catch {
        if (!controller.signal.aborted)
          setError("Could not load doctors. Reopen the form to retry.");
      }
    }
    load();
    return () => controller.abort();
  }, []);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget));
    if (form.appointmentEndTime <= form.appointmentStartTime)
      return setError("End time must be after start time.");
    setSaving(true);
    try {
      const response = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!response.ok) return setError((await response.json()).error);
      onCreated(String(form.appointmentDate));
    } catch {
      setError(
        "Could not confirm booking. Check your calendar before retrying.",
      );
    } finally {
      setSaving(false);
    }
  }
  return (
    <Dialog
      title="Schedule appointment"
      onClose={() => {
        if (!saving) onClose();
      }}
    >
      {error && (
        <div role="alert" className="auth_error">
          {error}
        </div>
      )}
      <form onSubmit={submit}>
        <label className="form_group">
          Appointment title
          <input name="appointmentName" required maxLength={150} />
        </label>
        <label className="form_group">
          Doctor
          <select name="doctorId" required defaultValue="">
            <option disabled value="">
              Choose a doctor
            </option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
                {d.specialty && " · " + d.specialty}
              </option>
            ))}
          </select>
        </label>
        <label className="form_group">
          Date
          <input
            name="appointmentDate"
            type="date"
            defaultValue={date}
            required
          />
        </label>
        <label className="form_group">
          Start time
          <input name="appointmentStartTime" type="time" required />
        </label>
        <label className="form_group">
          End time
          <input name="appointmentEndTime" type="time" required />
        </label>
        <div className="modal_buttons">
          <button
            type="button"
            disabled={saving}
            className="cancel_btn"
            onClick={onClose}
          >
            Cancel
          </button>
          <button disabled={saving || !doctors.length} className="save_btn">
            {saving ? "Saving…" : "Book appointment"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
