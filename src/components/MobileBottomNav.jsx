import { Link, useLocation } from "react-router-dom";
import { LayoutGrid } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { activeBottomDestination, bottomNavigation } from "../lib/userNavigation";

export default function MobileBottomNav() {
  const { profile } = useAuth();
  const { pathname } = useLocation();
  const active = activeBottomDestination(profile, pathname);
  const items = [...bottomNavigation(profile), { to: "/more", label: "More", icon: LayoutGrid }];
  return <nav className="mobile-bottom-nav" aria-label="Mobile navigation" data-mobile-navigation="bottom-v1">
    {items.map(({ to, label, icon: Icon }) => <Link key={to} to={to} aria-current={active === to ? "page" : false} className={active === to ? "is-active" : ""}>
      <Icon size={21} strokeWidth={1.8} aria-hidden="true" /><span>{label}</span>
    </Link>)}
  </nav>;
}
