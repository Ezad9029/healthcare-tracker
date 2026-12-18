"use client";
import ScheduleCalendar from "@/components/ScheduleCalendar";
import { usePatientRecords } from "@/lib/usePatientRecords";
export default function CalendarPage() {
  const { visits, load, loading, error } = usePatientRecords(false);
  if (loading) return <p>Loading calendar…</p>;
  return (
    <div className="dashboard_page">
      {error && (
        <p role="alert">
          {error} <button onClick={load}>Retry</button>
        </p>
      )}
      <ScheduleCalendar monthView appointments={visits} onRefresh={load} />
    </div>
  );
}
