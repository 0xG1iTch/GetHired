// The same isometric briefcase marks the destination in the drawing and the demo.
export function Briefcase(){
  return <svg viewBox="0 0 142 140" fill="none" aria-hidden="true" className="case-art">
    <path fill="var(--hot)" opacity=".12" d="M0 80l41-23 100 58-41 23Z"/>
    <g stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5">
      <path fill="var(--paper)" d="M8 25 36 9l99 57-27 16Z"/>
      <path fill="var(--foreground)" d="m108 82 27-16v49l-27 16Z"/>
      <path fill="var(--hot)" d="M8 25 108 82v49L8 74Z"/>
      <path stroke="var(--paper)" strokeWidth="1" d="M13 52l90 52m10-20 17-10v36l-17 10Z"/>
      <path fill="var(--hot)" d="m8 25 100 57v21L8 46Z"/>
      <path fill="var(--paper)" d="M51 65l14 8v14l-14-8Z"/>
      <path d="m55 73 6 3"/>
      <path fill="var(--foreground)" d="M50 34V17q0-9 8-5l27 16q6 3 6 10v20l-6-3V38q0-4-4-6L58 19q-3-2-3 2v16Z"/>
      <path fill="var(--paper)" d="M52 12l5-3q3-2 7 0l26 15q6 4 6 11v20l-5 3V38q0-7-6-10L58 12q-4-2-6 0Z"/>
    </g>
  </svg>;
}
