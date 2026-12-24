import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { appOrigin } from "@/app/auth/response";
import { identity } from "@/services/identity";
import { readStudentOffers } from "@/services/intra-live";
import { IntraDenied } from "@/sources/intra-live";

const Ticket = z.object({ code: z.string().min(1).max(2048), verifier: z.string().min(43),
  userId: z.uuid(), issuedAt: z.number() });

export async function POST(request: NextRequest) {
  function reply(status: number, body: unknown = {}) {
    const response = NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
    response.cookies.set("intra-read", "", { path: "/api/connect/42/live", maxAge: 0 });
    return response;
  }
  if (request.headers.get("origin") !== appOrigin()) return reply(403);
  try {
    const viewer = await identity.getViewer();
    const ticket = Ticket.safeParse(JSON.parse(request.cookies.get("intra-read")?.value ?? "null")).data;
    if (!viewer || !ticket || ticket.userId !== viewer.userId ||
        ticket.issuedAt > Date.now() || Date.now() - ticket.issuedAt > 90000) return reply(401);
    return reply(200, await readStudentOffers(viewer, ticket.code, ticket.verifier));
  } catch (error) {
    return reply(error instanceof IntraDenied ? 403 : 502);
  }
}
