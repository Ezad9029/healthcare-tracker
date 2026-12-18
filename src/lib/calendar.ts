export interface Appointment {
  id: string;
  appointmentName: string;
  doctorName: string | null;
  appointmentDate: string;
  appointmentStartTime: string;
  appointmentEndTime: string;
  status: string;
}
export const periods = ["This Week", "This Month", "This Year"] as const;
export type Period = (typeof periods)[number];
export const dayKey = (date: Date) => date.toISOString().slice(0, 10);
export function today(now = new Date()) {
  return dayKey(
    new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())),
  );
}
export function addDays(key: string, count: number) {
  const date = new Date(key);
  date.setUTCDate(date.getUTCDate() + count);
  return dayKey(date);
}
export function range(period: Period, key: string) {
  const date = new Date(key);
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const sunday = addDays(key, -date.getUTCDay());
  if (period === "This Week") return [sunday, addDays(sunday, 7)];
  if (period === "This Month")
    return [
      key.slice(0, 7) + "-01",
      dayKey(new Date(Date.UTC(year, month + 1, 1))),
    ];
  return [year + "-01-01", year + 1 + "-01-01"];
}
