import { brand } from "@/lib/brand";
import { CompanyLogo } from "@/components/companies/logo";
import { calendarLink, eventKinds, registerText, topics, whenText, whereText, type TechEvent } from "@/lib/events";
import "./events.css";

/** One event. `why` holds the reasons it suits this student, in words. */
export function EventCard({ event, why, today, children }: { event: TechEvent; why: string[]; today: string; children?: React.ReactNode }) {
  const soon = !!event.registerBy && event.registerBy >= today && Date.parse(event.registerBy) - Date.parse(today) < 15 * 864e5;
  const register = registerText(event, today), calendar = calendarLink(event), when = whenText(event);
  return <li className="event branded" id={`event-${event.id}`} style={brand(event.logo)}>
    <div className="event-date" aria-hidden="true">{event.startsOn ? <><span>{when.match(/[A-Z][a-z]{2}/)?.[0]}</span><b>{Number(event.startsOn.slice(8))}</b><small>{event.startsOn.slice(0, 4)}</small></> : <><span>Date</span><small className="pt-2">to be announced</small></>}</div>
    <div className="min-w-0">
      <div className="event-head"><div className="min-w-0"><h3>{event.title}</h3><p className="text-sm text-muted-foreground">{[eventKinds[event.kind], whereText(event), event.organizer].filter(Boolean).join(" · ")}</p></div><CompanyLogo name={event.organizer ?? event.title} logo={event.logo} /></div>
      <p className="mt-2 font-medium">{when}{register && <span className={soon ? "" : "font-normal text-muted-foreground"}>. {register}.</span>}</p>
      {event.about && <p className="mt-1">{event.about}</p>}
      {event.topics.length > 0 && !why.length && <p className="mt-1 text-sm text-muted-foreground">About {event.topics.map((t) => topics[t]).join(", ")}</p>}
      {why.length > 0 && <ul className="event-why" aria-label="Why it suits you">{why.map((reason) => <li key={reason}>{reason}</li>)}</ul>}
      <div className="event-actions"><a href={event.url} target="_blank" rel="noreferrer">Open its page</a>{calendar && <a href={calendar} target="_blank" rel="noreferrer">Add to Google Calendar</a>}{children}</div>
    </div>
  </li>;
}
