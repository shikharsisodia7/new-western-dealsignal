import { NextResponse } from "next/server";
import { addToShortlist, listingExists, removeFromShortlist } from "@/db/queries";
import { fail, handleWrite } from "@/lib/api";
import { currentSession, requireSession } from "@/lib/session";

type Context = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Context) {
  return handleWrite(request, async () => {
    const { id } = await params;
    if (!(await listingExists(id))) return fail(404, "That listing does not exist.");
    await addToShortlist(await requireSession(), id);
    return new NextResponse(null, { status: 204 });
  });
}

export async function DELETE(request: Request, { params }: Context) {
  return handleWrite(request, async () => {
    const { id } = await params;
    const session = await currentSession();
    if (session) await removeFromShortlist(session, id);
    return new NextResponse(null, { status: 204 });
  });
}
