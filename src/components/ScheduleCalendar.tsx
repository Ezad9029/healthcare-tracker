"use client";
import { useState } from "react";
import { addDays, today, Appointment } from "@/lib/calendar";
import VisitRow from "./VisitRow";
import MonthGrid from "./MonthGrid";
import AppointmentModal from "./AppointmentModal";
export default function ScheduleCalendar({
  monthView = false,
  appointments,
  onRefresh,
}: {
  monthView?: boolean;
  appointments: Appointment[];
  onRefresh: () => void;
}) {
  const [day, setDay] = useState(today);
  const [open, setOpen] = useState(false);
  const selected = appointments.filter((a) =>
    a.appointmentDate.startsWith(day),
  );
  const upcoming = appointments.filter(
    (a) =>
      a.status === "scheduled" &&
      a.appointmentDate.slice(0, 10) > day &&
      a.appointmentDate.slice(0, 10) <= addDays(day, 3),
  );
  return (
    <section className="activity_card">
      <div className="calendar_top">
        {monthView ? <h1>Calendar</h1> : <h2>Calendar</h2>}
        <button className="save_btn" onClick={() => setOpen(true)}>
          Book appointment
        </button>
      </div>
      {monthView && (
        <MonthGrid day={day} setDay={setDay} appointments={appointments} />
      )}
      <div className="date_controls">
        <button
          disabled={day === "0001-01-01"}
          aria-label="Previous day"
          onClick={() => setDay(addDays(day, -1))}
        >
          ‹
        </button>
        <input
          aria-label="Selected date"
          type="date"
          value={day}
          min="0001-01-01"
          max="9999-12-31"
          onChange={(e) => {
            if (e.target.value && e.target.validity.valid)
              setDay(e.target.value);
          }}
        />
        <button
          disabled={day === "9999-12-31"}
          aria-label="Next day"
          onClick={() => setDay(addDays(day, 1))}
        >
          ›
        </button>
        <button onClick={() => setDay(today())}>Today</button>
      </div>

      {!selected.length && (
        <p className="empty_msg">No appointments on this day.</p>
      )}
      {selected.map((a) => (
        <VisitRow key={a.id} visit={a} onRefresh={onRefresh} />
      ))}
      <h3>Next three days</h3>
      {upcoming.length === 0 && (
        <p className="empty_msg">No upcoming appointments.</p>
      )}
      {upcoming.map((a) => (
        <button
          className="visit_link"
          key={a.id}
          onClick={() => setDay(a.appointmentDate.slice(0, 10))}
        >
          {a.appointmentDate.slice(0, 10)} · {a.appointmentStartTime} ·{" "}
          {a.appointmentName}
        </button>
      ))}
      {open && (
        <AppointmentModal
          date={day}
          onClose={() => setOpen(false)}
          onCreated={(date) => {
            setOpen(false);
            setDay(date);
            onRefresh();
          }}
        />
      )}
    </section>
  );
}
