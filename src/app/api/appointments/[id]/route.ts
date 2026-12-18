import { auth } from "@/lib/auth";
import { audited } from "@/lib/security";
import { appointmentUpdateSchema, appointmentSchema } from "@/lib/validation";
import { BookingError, bookingData, bookingFailure } from "@/lib/booking";

type Context = { params: Promise<{ id: string }> };
async function change(request: Request, context: Context, remove: boolean) {
  const session = await auth();
  if (!session?.user.id)
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user.id;
  const { id } = await context.params;
  try {
    const patch = remove
      ? null
      : appointmentUpdateSchema.parse(await request.json());
    const status = patch && "status" in patch ? patch.status : undefined;
    const action = remove ? "delete" : (status ?? "edit");
    const result = await audited(actor, "appointment." + action, async (tx) => {
      const row = await tx.appointment.findUnique({ where: { id } });
      const doctor = row?.doctorId === actor && session.user.role === "doctor";
      if (!row || (row.userId !== actor && !doctor))
        throw new BookingError("Appointment not found", 404);
      const where = { id, updatedAt: row.updatedAt, status: row.status };
      if (!patch) {
        if (row.userId !== actor || row.status !== "cancelled")
          throw new BookingError(
            "Only the owner can delete a cancelled visit",
            403,
          );
        return tx.appointment.delete({ where });
      }
      if (row.status !== "scheduled")
        throw new BookingError("This appointment is already closed", 409);
      if ("status" in patch) {
        if (patch.status === "completed" && !doctor)
          throw new BookingError(
            "Only the assigned doctor can complete a visit",
            403,
          );
        return tx.appointment.update({ where, data: patch });
      }
      if (row.userId !== actor)
        throw new BookingError("Only the patient can edit details", 403);
      const fields = appointmentSchema.parse({
        appointmentName: row.appointmentName,
        doctorId: row.doctorId,
        appointmentDate: row.appointmentDate.toISOString().slice(0, 10),
        appointmentStartTime: row.appointmentStartTime,
        appointmentEndTime: row.appointmentEndTime,
        ...patch,
      });
      return tx.appointment.update({
        where,
        data: await bookingData(tx, actor, fields),
      });
    });
    return Response.json(remove ? { success: true } : result);
  } catch (error) {
    return bookingFailure(error);
  }
}
export function PATCH(request: Request, context: Context) {
  return change(request, context, false);
}
export function DELETE(request: Request, context: Context) {
  return change(request, context, true);
}
