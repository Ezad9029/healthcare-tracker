import { Appointment, Period, addDays } from "@/lib/calendar";
const colors = ["#00CFE8", "#7367F0", "#A8AAAE"];
export default function ActivityChart({
  appointments,
  period,
  start,
}: {
  appointments: Appointment[];
  period: Period;
  start: string;
}) {
  const yearly = period === "This Year";
  const weekly = period === "This Week";
  const size = yearly
    ? 12
    : weekly
      ? 7
      : new Date(
          Date.UTC(Number(start.slice(0, 4)), Number(start.slice(5, 7)), 0),
        ).getUTCDate();
  const activityData = Array.from({ length: size }, (_, i) => {
    const date = new Date(
      yearly
        ? start.slice(0, 4) + "-" + String(i + 1).padStart(2, "0") + "-01"
        : addDays(start, i),
    );
    const day = date.toLocaleDateString("en-GB", {
      timeZone: "UTC",
      ...(yearly
        ? { month: "short" }
        : weekly
          ? { weekday: "short" }
          : { day: "numeric" }),
    });
    return { day, bars: [0, 0, 0] };
  });
  for (const a of appointments) {
    const date = new Date(a.appointmentDate);
    const index = yearly
      ? date.getUTCMonth()
      : weekly
        ? date.getUTCDay()
        : date.getUTCDate() - 1;
    activityData[index].bars[
      ["scheduled", "completed", "cancelled"].indexOf(a.status)
    ]++;
  }
  const appointmentCount = appointments.length;
  const maxVal = Math.max(1, ...activityData.flatMap((d) => d.bars));
  const maxBarHeight = 60;

  return (
    <div className="activity_card">
      <div className="activity_header">
        <h2>Activity</h2>
        <span className="count">
          {appointmentCount} appointment{appointmentCount !== 1 ? "s" : ""}{" "}
          {period.toLowerCase()}
        </span>
      </div>
      <div className="activity_bars">
        {activityData.map(({ day, bars }) => {
          return (
            <div
              className="activity_day"
              role="img"
              aria-label={
                day +
                ": " +
                bars[0] +
                " scheduled, " +
                bars[1] +
                " completed, " +
                bars[2] +
                " cancelled"
              }
              key={day}
            >
              <div className="bars">
                {bars.map((count, i) => (
                  <div
                    key={i}
                    className="bar"
                    style={{
                      height: `${(count / maxVal) * maxBarHeight}px`,
                      backgroundColor: colors[i % colors.length],
                      minHeight: count > 0 ? "4px" : "2px",
                      opacity: count > 0 ? 1 : 0.3,
                    }}
                    title={`${["Scheduled", "Completed", "Cancelled"][i]}: ${count}`}
                  />
                ))}
              </div>
              <span className="day_label">{day}</span>
            </div>
          );
        })}
      </div>
      <div className="activity_legend">
        <span>
          <span className="legend_dot" style={{ backgroundColor: colors[0] }} />{" "}
          Scheduled
        </span>
        <span>
          <span className="legend_dot" style={{ backgroundColor: colors[1] }} />{" "}
          Completed
        </span>
        <span>
          <span className="legend_dot" style={{ backgroundColor: colors[2] }} />{" "}
          Cancelled
        </span>
      </div>
    </div>
  );
}
