"use client";
import { useState } from "react";
import { usePatientRecords } from "@/lib/usePatientRecords";
import { Period, periods, range, today } from "@/lib/calendar";
import HealthCard from "@/components/HealthCard";
import ActivityChart from "@/components/ActivityChart";
import ScheduleCalendar from "@/components/ScheduleCalendar";

export default function DashboardPage() {
  const [period, setPeriod] = useState<Period>("This Week");
  const { visits, health, load, query, loading, error } = usePatientRecords();
  if (loading) return <p>Loading records…</p>;
  const [start, end] = range(period, today());
  const inRange = (date: string) => date >= start && date < end;
  const visible = health.filter((c) => inRange(c.date));
  return (
    <div className="dashboard_page">
      <div className="dashboard_top">
        <h1>Dashboard</h1>
        <select
          className="time_filter_btn"
          aria-label="Activity and health check period"
          value={period}
          onChange={(e) => setPeriod(e.target.value as Period)}
        >
          {periods.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </div>
      {error && (
        <div role="alert">
          {error} <button onClick={load}>Retry</button>
        </div>
      )}
      {query && (
        <section className="activity_card">
          <h2>Search results · {visits.length + health.length}</h2>
          {visits.map((a) => (
            <p key={a.id}>
              {a.appointmentDate.slice(0, 10)} · {a.appointmentStartTime} ·{" "}
              {a.appointmentName} · {a.doctorName} · {a.status}
            </p>
          ))}
          {health.map((c) => (
            <p key={c.id}>
              {c.date.slice(0, 10)} · {c.title} · {c.progress}%
            </p>
          ))}
        </section>
      )}
      <ScheduleCalendar appointments={visits} onRefresh={load} />
      <ActivityChart
        appointments={visits.filter((a) => inRange(a.appointmentDate))}
        start={start}
        period={period}
      />
      <section className="health_cards">
        <h2>Health checks</h2>
        {!visible.length && (
          <p className="empty_msg">
            No health checks for {period.toLowerCase()}.
          </p>
        )}
        {visible.map((c) => (
          <HealthCard key={c.id} check={c} />
        ))}
      </section>
    </div>
  );
}
