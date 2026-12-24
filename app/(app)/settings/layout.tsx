import { SettingsNavigation } from "@/components/shell/nav";
import "./settings.css";

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return <div className="settings-layout">
    <SettingsNavigation />
    <div className="settings-content">{children}</div>
  </div>;
}
