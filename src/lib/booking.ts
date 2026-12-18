import { Prisma } from "@prisma/client";
import { z } from "zod";
import { appointmentFields } from "./validation";
export class BookingError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

export async function bookingData(
  tx: Prisma.TransactionClient,
  patient: string,
  fields: z.infer<typeof appointmentFields>,
) {
  const [doctor] = await tx.$queryRaw<
    { name: string | null }[]
  >`SELECT name FROM "User" WHERE id=${fields.doctorId} AND role='doctor' FOR SHARE`;
  if (!doctor || fields.doctorId === patient)
    throw new BookingError("Select an available doctor");
  return {
    ...fields,
    doctorName: doctor.name || "Doctor",
    appointmentDate: new Date(fields.appointmentDate),
  };
}
export function bookingFailure(error: unknown) {
  if (error instanceof BookingError)
    return Response.json({ error: error.message }, { status: error.status });
  if (error instanceof z.ZodError)
    return Response.json({ error: error.issues[0].message }, { status: 400 });
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2025"
  )
    return Response.json(
      { error: "Appointment changed. Refresh and try again." },
      { status: 409 },
    );
  return Response.json(
    { error: "Could not save appointment" },
    { status: 500 },
  );
}
