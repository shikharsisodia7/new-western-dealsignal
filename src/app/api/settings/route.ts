import { NextResponse } from "next/server";
import { saveSettings } from "@/db/queries";
import { fail, handleWrite } from "@/lib/api";
import { requireSession } from "@/lib/session";
import { settingsSchema } from "@/lib/settings";

const MAX_BYTES = 4_000;

export async function PUT(request: Request) {
  return handleWrite(request, async () => {
    if (Number(request.headers.get("content-length")) > MAX_BYTES) return fail(413, "Settings are too large.");
    const text = await request.text();
    if (text.length > MAX_BYTES) return fail(413, "Settings are too large.");

    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      return fail(400, "Settings must be JSON.");
    }
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) return fail(400, "One or more settings are out of range.");

    await saveSettings(await requireSession(), parsed.data);
    return new NextResponse(null, { status: 204 });
  });
}
