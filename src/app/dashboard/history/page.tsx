"use client";
import { useState } from "react";
import HealthCard from "@/components/HealthCard";
import VisitRow from "@/components/VisitRow";
import { today } from "@/lib/calendar";
import { usePatientRecords } from "@/lib/usePatientRecords";
export default function HistoryPage() {
  const { visits, health, loading, error, load } = usePatientRecords();
  const [type, setType] = useState("all");
  const [from, setFrom] = useState("");
  const [until, setUntil] = useState("");
  const current = today();
  const rows = [
    ...visits
      .filter((v) => v.status !== "scheduled" || v.appointmentDate < current)
      .map(
        (visit) =>
          ({
            date: visit.appointmentDate.slice(0, 10),
            type: "visit",
            visit,
          }) as const,
      ),
    ...health
      .filter((c) => c.date.slice(0, 10) <= current)
      .map(
        (check) =>
          ({ date: check.date.slice(0, 10), type: "check", check }) as const,
      ),
  ]
    .filter(
      (row) =>
        (type === "all" || row.type === type) &&
        row.date >= from &&
        (!until || row.date <= until),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  if (loading) return <p>Loading history…</p>;
  return (
    <div className="dashboard_page">
      <div className="dashboard_top">
        <h1>History</h1>
        <span aria-live="polite">{rows.length} records</span>
      </div>
      <div className="record_filters">
        <label>
          Record type
          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="all">All records</option>
            <option value="visit">Appointments</option>
            <option value="check">Health checks</option>
          </select>
        </label>
        <label>
          From
          <input
            type="date"
            max={until}
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </label>
        <label>
          Through
          <input
            type="date"
            min={from}
            value={until}
            onChange={(e) => setUntil(e.target.value)}
          />
        </label>
        <button
          className="cancel_btn"
          onClick={() => {
            setType("all");
            setFrom("");
            setUntil("");
          }}
        >
          Reset dates and type
        </button>
      </div>
      {error && (
        <p role="alert">
          {error} <button onClick={load}>Retry</button>
        </p>
      )}
      {until && until < from ? (
        <p role="alert">Choose an end date on or after the start date.</p>
      ) : (
        !rows.length && <p className="empty_msg">No matching history.</p>
      )}
      <div className="record_history">
        {rows.map((row, i) => (
          <div key={row.type === "visit" ? row.visit.id : row.check.id}>
            {rows[i - 1]?.date !== row.date && (
              <h2>
                {new Date(row.date).toLocaleDateString("en-GB", {
                  dateStyle: "long",
                  timeZone: "UTC",
                })}
              </h2>
            )}
            {row.type === "visit" ? (
              <VisitRow visit={row.visit} />
            ) : (
              <HealthCard check={row.check} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
