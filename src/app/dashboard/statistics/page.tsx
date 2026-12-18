"use client";
import { useState } from "react";
import ActivityChart from "@/components/ActivityChart";
import { periods, Period, range, today } from "@/lib/calendar";
import { usePatientRecords } from "@/lib/usePatientRecords";
export default function StatisticsPage() {
  const [period, setPeriod] = useState<Period>("This Month");
  const { visits, health, loading, error, load } = usePatientRecords();
  const [start, end] = range(period, today());
  const selected = visits.filter(
    (v) => v.appointmentDate >= start && v.appointmentDate < end,
  );
  const checks = health.filter((c) => c.date >= start && c.date < end);
  const doctors = new Map<string, number>();
  for (const visit of selected) {
    const name = visit.doctorName || "Unassigned";
    doctors.set(name, (doctors.get(name) ?? 0) + 1);
  }
  if (loading) return <p>Loading statistics…</p>;
  return (
    <div className="dashboard_page">
      <div className="dashboard_top">
        <h1>Statistics</h1>
        <select
          className="time_filter_btn"
          aria-label="Statistics period"
          value={period}
          onChange={(e) => setPeriod(e.target.value as Period)}
        >
          {periods.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </div>
      {error ? (
        <p role="alert">
          {error} <button onClick={load}>Retry</button>
        </p>
      ) : (
        <>
          <div className="metric_grid">
            {["scheduled", "completed", "cancelled"].map((status) => (
              <div className="activity_card" key={status}>
                <span>{status}</span>
                <strong>
                  {selected.filter((v) => v.status === status).length}
                </strong>
              </div>
            ))}
            <div className="activity_card">
              <span>Health checks</span>
              <strong>{checks.length}</strong>
            </div>
          </div>
          <ActivityChart
            appointments={selected}
            start={start}
            period={period}
          />
          <section className="activity_card">
            <h2>Appointments by doctor</h2>
            {!doctors.size && (
              <p className="empty_msg">No appointments in this period.</p>
            )}
            {Array.from(doctors)
              .sort((a, b) => b[1] - a[1])
              .map(([name, count]) => (
                <div key={name} className="doctor_total">
                  <span>{name}</span>
                  <progress
                    value={count}
                    max={selected.length}
                    aria-label={name}
                  />
                  <strong>{count}</strong>
                </div>
              ))}
          </section>
        </>
      )}
    </div>
  );
}
