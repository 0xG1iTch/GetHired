import { NextResponse, type NextRequest } from "next/server";
import { appOrigin, authResponse, unavailable } from "../response";

export async function POST(request: NextRequest) {
  try {
    const origin = appOrigin();
    if (request.headers.get("origin") !== origin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const { client, response } = authResponse(request);
    const { error } = await client.auth.signOut({ scope: "local" });
    if (error) return unavailable();
    response.headers.set("Location", `${origin}/sign-in`);
    response.headers.set("Clear-Site-Data", '"storage"'); // half-filled forms (components/keep-answers.ts) must not reach the next person
    return response;
  } catch { return unavailable(); }
}
