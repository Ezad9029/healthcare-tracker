"use client";
import { useState, useContext } from "react";
import AppointmentModal from "@/components/AppointmentModal";
import VisitRow from "@/components/VisitRow";
import { Search } from "@/components/Providers";
import { today } from "@/lib/calendar";
import { usePatientRecords } from "@/lib/usePatientRecords";
export default function AppointmentsPage() {
  const { visits, load, loading, error } = usePatientRecords(false);
  const { setQuery } = useContext(Search);
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState("");
  const filtered = visits.filter(
    (v) =>
      (filter === "all" || v.status === filter) &&
      v.appointmentDate.startsWith(date),
  );
  const upcoming = filtered.filter((v) => v.appointmentDate >= today());
  const past = filtered.filter((v) => v.appointmentDate < today()).reverse();
  if (loading) return <p>Loading appointments…</p>;
  return (
    <div className="dashboard_page">
      <div className="dashboard_top">
        <h1>Appointments</h1>
        <button className="save_btn" onClick={() => setOpen(true)}>
          Book appointment
        </button>
      </div>
      <section className="activity_card">
        <div className="record_filters">
          <label>
            Status
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">All appointments</option>
              <option value="scheduled">Scheduled</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </label>
          <label>
            Visit date
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <button
            className="cancel_btn"
            onClick={() => {
              setFilter("all");
              setDate("");
              setQuery("");
            }}
          >
            Reset
          </button>
        </div>
        {error && (
          <p role="alert">
            {error} <button onClick={load}>Retry</button>
          </p>
        )}
        {!filtered.length && (
          <p className="empty_msg">No matching appointments.</p>
        )}
        {[
          { title: "Today and later", rows: upcoming },
          { title: "Past dates", rows: past },
        ].map(
          ({ title, rows }) =>
            rows.length > 0 && (
              <section className="visit_group" key={title}>
                <h2>
                  {title} · {rows.length}
                </h2>
                {rows.map((v) => (
                  <VisitRow key={v.id} showDate visit={v} onRefresh={load} />
                ))}
              </section>
            ),
        )}
      </section>
      {open && (
        <AppointmentModal
          date={date || today()}
          onClose={() => setOpen(false)}
          onCreated={(key) => {
            setOpen(false);
            setFilter("all");
            setDate(key);
            setQuery("");
            load();
          }}
        />
      )}
    </div>
  );
}
