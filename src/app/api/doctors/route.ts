import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
export async function GET() {
  const session = await auth();
  if (!session?.user.id)
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  return Response.json(
    await prisma.user.findMany({
      where: { role: "doctor", id: { not: session.user.id } },
      select: { id: true, name: true, specialty: true },
      orderBy: { name: "asc" },
    }),
  );
}
