import { Appointment, addDays, dayKey, today } from "@/lib/calendar";

export default function MonthGrid({
  day,
  setDay,
  appointments,
}: {
  day: string;
  setDay: (day: string) => void;
  appointments: Appointment[];
}) {
  const first = day.slice(0, 7) + "-01";
  const month = new Date(first);
  function offset(count: number) {
    const date = new Date(first);
    date.setUTCMonth(date.getUTCMonth() + count);
    return dayKey(date);
  }
  const last = new Date(first);
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  const counts = new Map<string, number>();
  for (const visit of appointments) {
    const key = visit.appointmentDate.slice(0, 10);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const current = today();
  return (
    <>
      <div className="month_title">
        <button
          className="cancel_btn"
          aria-label="Previous month"
          disabled={first === "0001-01-01"}
          onClick={() => setDay(offset(-1))}
        >
          ‹
        </button>
        <h2 aria-live="polite">
          {month.toLocaleDateString("en-GB", {
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          })}
        </h2>
        <button
          className="cancel_btn"
          aria-label="Next month"
          disabled={first === "9999-12-01"}
          onClick={() => setDay(offset(1))}
        >
          ›
        </button>
      </div>
      <div className="month_grid">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((name) => (
          <span key={name}>{name}</span>
        ))}
        {Array.from({ length: last.getUTCDate() }, (_, i) => {
          const key = addDays(first, i);
          const count = counts.get(key) ?? 0;
          return (
            <button
              key={key}
              style={
                i === 0 ? { gridColumnStart: month.getUTCDay() + 1 } : undefined
              }
              aria-label={key + ", " + count + " appointments"}
              aria-current={key === current ? "date" : undefined}
              aria-pressed={day === key}
              onClick={() => setDay(key)}
            >
              {i + 1}
              {count > 0 && <small>{count}</small>}
            </button>
          );
        })}
      </div>
    </>
  );
}
