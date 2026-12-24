import { FlaskConical, Users } from "lucide-react";
import "./marks.css";

/** The one sign for everything invented (UX-51, UX-93). Its colour is used for nothing else. */
export const DemoMark = () => <span className="mark demo-mark"><FlaskConical size={12} aria-hidden="true" />Demo</span>;
/** A real story our team collected (UX-94), so nobody takes it for one a student published here. */
export const TeamMark = () => <span className="mark team-mark"><Users size={12} aria-hidden="true" />Team story</span>;
