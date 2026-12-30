import { useFeatures } from "../lib/features";
import { Link } from "react-router-dom";
import { Crown, Lock } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { isPro } from "../lib/subscription";
import { destinationDescriptions, userNavigation } from "../lib/userNavigation";
import SidebarFooter from "../components/SidebarFooter";

export default function MoreNavigation() {
  const { isOn } = useFeatures();
  const { profile } = useAuth();
  const groups = [];
  for (const item of userNavigation(profile,isOn)) {
    if (item.section) groups.push({ name: item.section, items: [] });
    else groups[groups.length - 1].items.push(item);
  }
  const pro = isPro(profile);
  return <div className="more-navigation" data-more-navigation="cards-v1">
    <header><p className="eyebrow text-text-muted">Your Academicall</p><h1 className="text-2xl font-semibold text-text-primary">More</h1><p className="text-sm text-text-secondary">All your destinations, in one place.</p></header>
    {groups.filter((group) => group.items.length).map((group) => <section key={group.name} aria-label={group.name}>
      <h2>{group.name}</h2><div className="more-card-grid">
        {group.items.map(({ to, label, icon: Icon, proOnly }) => <Link key={to} to={to} aria-label={label} className="more-destination-card">
          <span className="more-card-icon"><Icon size={21} aria-hidden="true" /></span><span><strong>{label} {proOnly && !pro && <Lock size={12} aria-label="Pro feature" />}</strong><small>{destinationDescriptions[to]}</small></span>
        </Link>)}
      </div>
    </section>)}
    {!pro && isOn("upgrade") && profile?.role !== "aspirant" && <Link to="/upgrade" className="more-destination-card" aria-label="Upgrade to Pro"><span className="more-card-icon"><Crown size={21} /></span><span><strong>Upgrade to Pro</strong><small>Explore the existing Pro study tools.</small></span></Link>}
    <section className="more-account" aria-label="Theme and account"><h2>Theme & account</h2><SidebarFooter /></section>
  </div>;
}
