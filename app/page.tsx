import {redirect} from "next/navigation";
import {identity} from "@/services/identity";
import {Landing} from "@/components/landing/landing";
export default async function Home(){
  if(await identity.getViewer())redirect("/opportunities");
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
