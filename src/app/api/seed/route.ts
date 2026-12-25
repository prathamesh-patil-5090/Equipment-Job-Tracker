import { handleApiError } from "@/lib/api-error";
import { seedDatabase } from "@/lib/seed-db";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    let replace = false;
    try {
      const body = (await request.json()) as { replace?: boolean };
      replace = Boolean(body?.replace);
    } catch {
      replace = false;
    }

    const counts = await seedDatabase({ replace });
    return Response.json({ ok: true, replace, counts });
  } catch (error) {
    return handleApiError(error, "Failed to seed MongoDB");
  }
}
