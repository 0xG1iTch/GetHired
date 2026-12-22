import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { ConnectionRow } from "@/components/shell/connection-row";
import type { Connection } from "@/lib/contracts";

const html = (status: Connection["status"], connectHref: string | null = "/api/connect/42") =>
  renderToStaticMarkup(<ConnectionRow connection={{ provider: "42", status, login: "demo" }} connectHref={connectHref} />);

describe("each connection shows its own status (UX-41, UX-E15)", () => {
  test("the four states read differently, in text", () => {
    expect(html("not-connected")).toContain("Not connected");
    expect(html("importing")).toContain("Importing your projects");
    expect(html("connected")).toContain("Connected as demo");
    expect(html("failed")).toContain("Import failed");
  });
  test("only a missing or failed connection offers an action", () => {
    expect(html("not-connected")).toContain('href="/api/connect/42"');
    expect(html("failed")).toContain("Try again 42 Intra");
    expect(html("importing")).not.toContain("<a ");
    expect(html("connected")).not.toContain("<a ");
  });
  test("without a route the button is disabled, never a dead link", () => {
    expect(html("not-connected", null)).toContain("disabled");
    expect(html("not-connected", null)).not.toContain("<a ");
  });
});
