import { cache } from "react";
import { redirect } from "next/navigation";
import { identity } from "@/services/identity";

// Every page in this folder starts with this: a layout does not run again when the student changes page.
export const requireViewer = cache(async () => (await identity.getViewer()) ?? redirect("/sign-in"));
