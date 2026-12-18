import { audited } from "@/lib/security";
import { bookingData, bookingFailure } from "@/lib/booking";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { appointmentSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = Math.max(
      1,
      parseInt(searchParams.get("page") || "1", 10) || 1,
    );
    const limit = Math.min(
      50,
      Math.max(1, parseInt(searchParams.get("limit") || "20", 10) || 20),
    );
    const skip = (page - 1) * limit;

    const [appointments, total] = await Promise.all([
      prisma.appointment.findMany({
        where: { userId: session.user.id },
        orderBy: [{ appointmentDate: "asc" }, { id: "asc" }],
        skip,
        take: limit,
      }),
      prisma.appointment.count({ where: { userId: session.user.id } }),
    ]);

    return NextResponse.json({
      data: appointments,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Failed to fetch appointments:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validated = appointmentSchema.parse(body);

    const userId = session.user.id;
    const appointment = await audited(
      userId,
      "appointment.scheduled",
      async (tx) =>
        tx.appointment.create({
          data: { userId, ...(await bookingData(tx, userId, validated)) },
        }),
    );
    return NextResponse.json(appointment, { status: 201 });
  } catch (error) {
    return bookingFailure(error);
  }
}
