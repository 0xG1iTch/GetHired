import {redirect} from "next/navigation";
import {identity} from "@/services/identity";
import {Landing} from "@/components/landing/landing";
import { getServerEnv } from "@/lib/env";
import type { Metadata } from "next";

// What Google and a shared link show.
export function generateMetadata(): Metadata {
  const site = getServerEnv().APP_URL, title = "GetHired: internships and jobs in Morocco for 1337 students and alumni";
  const description = "Find a career direction from your 1337 projects. Check employer requirements, decide where to apply and see what to learn next.";
  return { title: { absolute: title }, description, ...(site && { metadataBase: new URL(site), alternates: { canonical: "/" } }), openGraph: { title, description, siteName: "GetHired", type: "website", ...(site && { url: "/" }) } };
}
export default async function Home(){
  if(await identity.getViewer())redirect("/agent");
  // Run before the browser restores the previous offset or follows a stale fragment.
  return <>
    <script dangerouslySetInnerHTML={{__html: `
      if (performance.getEntriesByType("navigation")[0]?.type === "reload") {
        const previous = history.scrollRestoration;
        history.scrollRestoration = "manual";
        if (location.hash) history.replaceState(history.state, "", location.pathname + location.search);
        window.scrollTo({top: 0, behavior: "instant"});
        window.addEventListener("pageshow", () => requestAnimationFrame(() => {
          window.scrollTo({top: 0, behavior: "instant"});
          history.scrollRestoration = previous;
        }), {once: true});
      }
    `}} />
    <Landing/>
  </>;
}
