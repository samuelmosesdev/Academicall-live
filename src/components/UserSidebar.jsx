import { useTheme } from "../context/ThemeContext";
import { Crown, Lock } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { userNavigation, navigationActive } from "../lib/userNavigation";
import { useAuth } from "../context/AuthContext";
import { isPro } from "../lib/subscription";
import { useUserDashboardData } from "../hooks/useUserDashboardData";
import { useGroups } from "../hooks/useGroups";
import SidebarFooter from "./SidebarFooter";


export default function UserSidebar({ onNavigate }) {
  const { isDark } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const { profile, user } = useAuth();
  const pro = isPro(profile);
  const aspirant = profile?.role === "aspirant";
  const { totalUnread: groupUnread = 0 } = useGroups(user?.uid);
  const { unreadCount: unread = 0 } = useUserDashboardData();

  function go(to) {
    navigate(to);
    onNavigate?.();
  }

  return (
    <aside className="sidebar-ink flex h-full w-[16.5rem] shrink-0 flex-col overflow-y-auto px-3 pb-5 pt-7">
      <button type="button" onClick={() => go("/home")} className="px-3 pb-3 text-left" aria-label="Dashboard">
        <img src={isDark ? "/brand/logo-horizontal-reversed.png" : "/brand/logo-horizontal.png"} alt="Academicall" className="h-[22px] w-auto" />
      </button>

      <nav className="flex-1">
        {userNavigation(profile).map((item) => {
          if (item.section) return <p key={item.section} className="nav-section">{item.section}</p>;
          const { label, icon: Icon, to, proOnly, badgeKey } = item;
          const isActive = navigationActive(to, location.pathname);
          const locked = proOnly && !pro;
          const badgeCount = badgeKey === "groups" ? groupUnread : badgeKey === "house" ? 0 : unread;
          const showBadge =
            badgeCount > 0 &&
            (badgeKey === "notif" || badgeKey === "groups" || (badgeKey === "dept" && location.pathname !== "/programme"));
          return (
            <button
              key={label}
              type="button"
              onClick={() => go(to)}
              aria-current={isActive ? "page" : undefined}
              className={`group mb-0.5 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[0.87rem] transition-colors ${
                isActive ? "nav-item-active" : "text-text-secondary hover:bg-bg-panel-alt hover:text-text-primary"
              }`}
            >
              <Icon size={17} strokeWidth={1.7} />
              <span className="flex-1 text-left">{label}</span>
              {showBadge && (
                <span className="flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-lemon px-1.5 text-[0.7rem] font-semibold text-midnight">
                  {badgeCount > 9 ? "9+" : badgeCount}
                </span>
              )}
              {locked && <Lock size={13} className="opacity-50" />}
            </button>
          );
        })}
      </nav>

      {!pro && !aspirant && (
        <button
          type="button"
          onClick={() => go("/upgrade")}
          className="mx-1 mt-6 rounded-2xl bg-lemon p-4 text-left text-midnight transition hover:brightness-105"
        >
          <div className="flex items-center justify-between">
            <span className="eyebrow text-midnight/60">Pro</span>
            <Crown size={16} />
          </div>
          <p className="mt-3 text-[0.95rem] font-semibold leading-snug">Unlock your timetable</p>
          <p className="mt-1 text-xs leading-relaxed text-midnight/65">Plus unlimited AI quizzes.</p>
        </button>
      )}
      <SidebarFooter onNavigate={onNavigate} />
    </aside>
  );
}
