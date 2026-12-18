"use client";
import { useState, useCallback, useEffect, useContext } from "react";
import { Search } from "@/components/Providers";
import { Appointment } from "@/lib/calendar";
import { allPages, matches } from "@/lib/records";
interface HealthCheck {
  id: string;
  title: string;
  icon: string;
  date: string;
  progress: number;
  color: string;
}

export function usePatientRecords(includeHealth = true) {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [checks, setChecks] = useState<HealthCheck[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const query = useContext(Search).query.toLowerCase().trim();
  const load = useCallback(async () => {
    try {
      const [visits, health] = await Promise.all([
        allPages<Appointment>("/api/appointments"),
        includeHealth ? allPages<HealthCheck>("/api/health-checks") : [],
      ]);
      setAppointments(
        visits.sort(
          (a, b) =>
            a.appointmentDate.localeCompare(b.appointmentDate) ||
            a.appointmentStartTime.localeCompare(b.appointmentStartTime),
        ),
      );
      setChecks(health);
      setError("");
    } catch {
      setError("Could not refresh records. Displayed data may be out of date.");
    } finally {
      setLoading(false);
    }
  }, [includeHealth]);
  useEffect(() => {
    load();
  }, [load]);
  const visits = appointments.filter((a) =>
    matches(
      query,
      a.appointmentName,
      a.doctorName,
      a.status,
      a.appointmentDate,
    ),
  );
  const health = checks.filter((c) => matches(query, c.title, c.date));
  return { visits, health, query, load, loading, error };
}
