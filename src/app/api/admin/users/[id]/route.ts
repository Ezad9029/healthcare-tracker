import { audited } from "@/lib/security";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { userUpdateSchema } from "@/lib/validation";

class ActiveBookings extends Error {}
async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user || user.role !== "admin") return null;
  return user;
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const admin = await requireAdmin();
    if (!admin)
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { id } = await params;
    const body = await request.json();
    const validated = userUpdateSchema.parse(body);

    if (id === admin.id) {
      return NextResponse.json(
        { error: "Cannot modify your own role" },
        { status: 400 },
      );
    }

    const updated = await audited(
      admin.id,
      validated.role ? "user.role." + validated.role : "user.update",
      async (tx) => {
        if (validated.role && validated.role !== "doctor") {
          await tx.$queryRaw`SELECT id FROM "User" WHERE id=${id} FOR UPDATE`;
          if (
            await tx.appointment.count({
              where: { doctorId: id, status: "scheduled" },
            })
          )
            throw new ActiveBookings();
        }
        return tx.user.update({
          where: { id },
          data: {
            ...(validated.role && {
              role: validated.role,
              sessionVersion: { increment: 1 },
            }),
            ...(validated.name && { name: validated.name }),
            specialty:
              validated.role === "doctor"
                ? validated.specialty || undefined
                : validated.role
                  ? null
                  : validated.specialty !== undefined
                    ? validated.specialty
                    : undefined,
          },
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            specialty: true,
            createdAt: true,
            _count: { select: { appointments: true, healthChecks: true } },
          },
        });
      },
    );

    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof ActiveBookings)
      return NextResponse.json(
        {
          error:
            "Resolve scheduled appointments before changing this doctor’s role.",
        },
        { status: 409 },
      );
    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json(
        { error: "Validation failed", details: JSON.parse(error.message) },
        { status: 400 },
      );
    }
    console.error("Failed to update user:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const admin = await requireAdmin();
    if (!admin)
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { id } = await params;

    if (id === admin.id) {
      return NextResponse.json(
        { error: "Cannot delete your own account" },
        { status: 400 },
      );
    }

    await audited(admin.id, "user.delete", (tx) =>
      tx.user.delete({
        where: {
          id,
          appointments: { none: {} },
          assigned: { none: {} },
          healthChecks: { none: {} },
        },
        select: { id: true },
      }),
    );
    return NextResponse.json({ success: true });
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      (error.code === "P2003" || error.code === "P2025")
    )
      return NextResponse.json(
        { error: "This account has linked records and cannot be deleted." },
        { status: 409 },
      );
    console.error("Failed to delete user:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
