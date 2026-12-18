import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { today } from "../src/lib/calendar";
const db = new PrismaClient();
async function seed() {
  const url = new URL(process.env.DATABASE_URL!);
  const password = process.env.DEMO_PASSWORD;
  if (
    process.env.NODE_ENV === "production" ||
    process.env.ALLOW_DEMO_SEED !== "yes" ||
    !["localhost", "127.0.0.1"].includes(url.hostname) ||
    url.pathname !== "/healthcare_demo" ||
    url.search ||
    !password ||
    password.length < 12 ||
    bcrypt.truncates(password)
  ) {
    throw new Error(
      "Use a local healthcare_demo database, ALLOW_DEMO_SEED=yes and a private DEMO_PASSWORD (12+ characters, 72 bytes maximum).",
    );
  }
  const passwordHash = await bcrypt.hash(password, 12);
  await db.$transaction(async (tx) => {
    const [target] = await tx.$queryRaw<
      { name: string }[]
    >`SELECT current_database() AS name`;
    if (target.name !== "healthcare_demo")
      throw new Error("Unexpected database");
    if (await tx.user.count()) {
      console.log("Existing accounts found. Skipping demo setup.");
      return;
    }
    for (const role of ["admin", "doctor", "user"]) {
      await tx.user.create({
        data: {
          id: "demo-" + role,
          role,
          name: "Demo " + role,
          email: role + "@example.test",
          passwordHash,
        },
      });
    }
    await tx.appointment.create({
      data: {
        userId: "demo-user",
        doctorId: "demo-doctor",
        doctorName: "Demo doctor",
        appointmentName: "Checkup",
        appointmentDate: new Date(today()),
        appointmentStartTime: "10:00",
        appointmentEndTime: "10:30",
      },
    });
    await tx.healthCheck.create({
      data: {
        userId: "demo-user",
        title: "Example check",
        icon: "🩺",
        date: new Date(today()),
        progress: 50,
        color: "#0284c7",
      },
    });
  });
}
seed()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
