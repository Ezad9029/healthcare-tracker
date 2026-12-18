import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { spawn, execFileSync } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { allPages } from "../src/lib/records.ts";

const base = "http://127.0.0.1:3157";
const password = randomUUID();
async function login(email) {
  const csrf = await fetch(base + "/api/auth/csrf");
  const { csrfToken } = await csrf.json();
  const reply = await fetch(base + "/api/auth/callback/credentials", {
    method: "POST",
    redirect: "manual",
    headers: {
      cookie: csrf.headers
        .getSetCookie()
        .map((c) => c.split(";")[0])
        .join("; "),
      "X-Auth-Return-Redirect": "1",
    },
    body: new URLSearchParams({ email, password, csrfToken }),
  });
  const cookie = reply.headers
    .getSetCookie()
    .find((c) => c.startsWith("authjs.session-token="));
  assert.ok(cookie, await reply.text());
  return cookie.split(";")[0];
}
test(
  "booking, authorization, pagination and revocation",
  { skip: !process.env.TEST_DATABASE_URL },
  async (t) => {
    const url = new URL(process.env.TEST_DATABASE_URL);
    assert.ok(["localhost", "127.0.0.1"].includes(url.hostname));
    const schema = "test_" + randomUUID().replaceAll("-", "");
    url.searchParams.set("schema", schema);
    const env = {
      ...process.env,
      DATABASE_URL: url.href,
      AUTH_SECRET: randomUUID(),
      AUTH_URL: base,
      NEXTAUTH_URL: base,
    };
    const db = new PrismaClient({ datasourceUrl: url.href });
    t.after(async () => {
      await db.$executeRawUnsafe(
        'DROP SCHEMA IF EXISTS "' + schema + '" CASCADE',
      );
      await db.$disconnect();
    });
    execFileSync("node_modules/.bin/prisma", ["migrate", "deploy"], { env });
    const server = spawn(
      "node_modules/.bin/next",
      ["start", "-H", "127.0.0.1", "-p", "3157"],
      { env, stdio: "inherit" },
    );
    t.after(() => server.kill());
    for (let i = 0; i < 100; i++) {
      assert.equal(server.exitCode, null);
      try {
        if ((await fetch(base + "/login")).ok) break;
      } catch {}
      await delay(100);
    }
    const hash = await bcrypt.hash(password, 4);
    async function account(role) {
      const user = await db.user.create({
        data: {
          email: randomUUID() + "@example.test",
          name: role,
          role,
          passwordHash: hash,
        },
      });
      return { ...user, cookie: await login(user.email) };
    }
    const patient = await account("user"),
      doctor = await account("doctor"),
      other = await account("doctor"),
      admin = await account("admin");
    async function request(user, path, method = "GET", body, status = 200) {
      const response = await fetch(base + "/api/" + path, {
        method,
        headers: { cookie: user.cookie, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const text = await response.text();
      assert.equal(
        response.status,
        status,
        method + " " + path + " " + text.slice(0, 180),
      );
      return JSON.parse(text);
    }
    const registration = {
      name: "New account",
      email: randomUUID() + "@example.test",
      password,
    };
    await request(
      patient,
      "auth/register",
      "POST",
      { ...registration, password: "short" },
      400,
    );
    await request(patient, "auth/register", "POST", registration, 201);
    for (let i = 0; i < 4; i++)
      await request(patient, "auth/register", "POST", registration, 409);
    await request(patient, "auth/register", "POST", registration, 429);
    const data = {
      appointmentName: "Review",
      doctorId: doctor.id,
      appointmentDate: "2027-01-01",
      appointmentStartTime: "10:00",
      appointmentEndTime: "10:30",
    };
    await request(
      patient,
      "appointments",
      "POST",
      { ...data, appointmentEndTime: "09:00" },
      400,
    );
    await request(
      patient,
      "appointments",
      "POST",
      { ...data, doctorId: admin.id },
      400,
    );
    const visit = await request(patient, "appointments", "POST", data, 201);
    const path = "appointments/" + visit.id;
    assert.equal(visit.appointmentDate, "2027-01-01T00:00:00.000Z");
    assert.equal(
      (await request(doctor, "doctor/appointments")).data[0].id,
      visit.id,
    );
    assert.equal((await request(other, "doctor/appointments")).data.length, 0);
    await request(patient, path, "PATCH", { status: "completed" }, 403);
    await request(other, path, "PATCH", { status: "completed" }, 404);
    await request(doctor, path, "PATCH", { notes: "edit" }, 403);
    await request(
      admin,
      "admin/users/" + doctor.id,
      "PATCH",
      { role: "user" },
      409,
    );
    await request(doctor, path, "PATCH", { status: "completed" });
    await request(patient, path, "PATCH", { status: "cancelled" }, 409);
    await request(patient, path, "DELETE", undefined, 403);
    const cancelled = await request(patient, "appointments", "POST", data, 201);
    await request(doctor, "appointments/" + cancelled.id, "PATCH", {
      status: "cancelled",
    });
    await request(patient, "appointments/" + cancelled.id, "DELETE");
    const second = await request(patient, "appointments", "POST", data, 201);
    await request(patient, "appointments/" + second.id, "PATCH", {
      status: "cancelled",
    });
    await request(patient, "appointments/" + second.id, "DELETE");
    const check = await request(
      patient,
      "health-checks",
      "POST",
      { title: "test", progress: 75, color: "#123456", date: "2026-12-31" },
      201,
    );
    await request(other, "health-checks/" + check.id, "DELETE", undefined, 404);
    await request(patient, "health-checks/" + check.id, "PATCH", {
      progress: 80,
    });
    await request(admin, "admin/users/" + patient.id, "DELETE", undefined, 409);
    assert.equal(
      await db.auditEvent.count({
        where: { targetId: check.id, actorId: patient.id },
      }),
      2,
    );
    assert.equal(
      await db.auditEvent.count({
        where: {
          targetId: visit.id,
          actorId: doctor.id,
          action: "appointment.completed",
        },
      }),
      1,
    );
    await db.appointment.createMany({
      data: Array.from({ length: 55 }, () => ({
        ...data,
        userId: patient.id,
        appointmentDate: new Date(data.appointmentDate),
      })),
    });
    const original = global.fetch;
    try {
      global.fetch = (url, options) =>
        original(url, { ...options, headers: { cookie: patient.cookie } });
      const records = await allPages(base + "/api/appointments");
      assert.equal(new Set(records.map((r) => r.id)).size, 56);
    } finally {
      global.fetch = original;
    }
    await request(admin, "admin/users/" + other.id, "PATCH", { role: "user" });
    await request(other, "profile", "GET", undefined, 401);
    await request(patient, "profile", "PATCH", {
      currentPassword: password,
      newPassword: randomUUID(),
    });
    await request(patient, "profile", "GET", undefined, 401);
  },
);
