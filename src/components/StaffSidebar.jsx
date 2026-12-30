import { useFeatures } from "../lib/features";
import { adminControlIsActive } from "../lib/featureAvailability";
import { useTheme } from "../context/ThemeContext";
import {
  GraduationCap,
  LayoutDashboard,
  FileText,
  ClipboardList,
  BookOpen,
  Settings,
  LogOut,
  Megaphone,
  MessageSquare,
  Users,
  FolderArchive,
  ClipboardCheck,
  Wallet,
  ScrollText,
  Newspaper,
  Feather,
  ShieldCheck,
  Compass,
  Building2,
  GalleryHorizontalEnd,
  Shield,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { canAny, hasTag } from "../lib/roles";

/** Each item shows only when the admin has given this staff member the permission. */
const NAV_ITEMS = [
  { label: "Dashboard", icon: LayoutDashboard, to: "/staff" },
  { label: "Staff HQ", icon: MessageSquare, to: "/staff/staff-chat" },
  { label: "Responsibilities", icon: ClipboardCheck, to: "/staff/responsibilities" },
  { label: "Users", icon: Users, to: "/staff/users", caps: ["users.view"] },
  { label: "Staff access", icon: ShieldCheck, to: "/staff/access", caps: ["users.news", "users.secretary"] },
  { label: "Aspirants", icon: Compass, to: "/staff/aspirants", caps: ["aspirants.view", "aspirants.manage"] },
  { label: "Aspirant Houses", icon: Building2, to: "/staff/houses", caps: ["houses.manage", "users.houseLeader"] },
  { label: "Dashboard board", icon: GalleryHorizontalEnd, to: "/staff/board", caps: ["board.manage"] },
  { label: "Feed & Posts", icon: Megaphone, to: "/staff/announcements", caps: ["announcements.publish"] },
  { label: "Dept Feeds", icon: Megaphone, to: "/staff/feeds" },
  { label: "Documents", icon: FileText, to: "/staff/documents", caps: ["documents.review", "documents.manage"] },
  { label: "Document Center", icon: FolderArchive, to: "/staff/files", caps: ["files.center"] },
  { label: "Academics", icon: GraduationCap, to: "/staff/academics", caps: ["academics.manage"] },
  { label: "Courses", icon: BookOpen, to: "/staff/courses", caps: ["courses.manage"] },
  { label: "CBT Builder", icon: ClipboardList, to: "/staff/cbt-builder", caps: ["cbt.manage"] },
  { label: "Requests", icon: ClipboardCheck, to: "/staff/requests", caps: ["requests.review"] },
  { label: "Payments", icon: Wallet, to: "/staff/payments", caps: ["payments.review"] },
  { label: "Activity log", icon: ScrollText, to: "/staff/activity-log", caps: ["activity.view"] },
  { label: "News desk", icon: Newspaper, to: "/news/desk", duty: ["news", "newsChief"] },
  { label: "Secretariat", icon: Feather, to: "/secretariat", duty: "secretary" },
  { label: "House desk", icon: Shield, to: "/house-desk", duty: "houseLeader" },
];

export default function StaffSidebar({ onNavigate }) {
  const { isDark } = useTheme();
  const { isUserFeatureOn } = useFeatures();
  const location = useLocation();
  const navigate = useNavigate();
  const { profile, logout } = useAuth();
  const roleLabel =
    profile?.role === "manager"
      ? "Manager"
      : profile?.role === "support"
        ? "Support"
        : "Staff";

  function go(to) {
    navigate(to);
    onNavigate?.();
  }

  async function handleLogout() {
    await logout();
    navigate("/", { replace: true });
    onNavigate?.();
  }

  return (
    <aside className="sidebar-ink flex h-full w-[16.5rem] shrink-0 flex-col overflow-y-auto px-3 pb-5 pt-7">
      <div className="px-2 pb-4">
        <img src={isDark ? "/brand/logo-horizontal-reversed.png" : "/brand/logo-horizontal.png"} alt="Academicall" className="h-[22px] w-auto" />
      </div>

      <div className="mb-6 mx-2 rounded-xl border border-border-subtle bg-bg-panel px-3 py-2.5">
        <p className="text-sm font-semibold text-text-primary truncate">
          {profile?.nickname || profile?.name || "Staff"}
        </p>
        <p className="text-xs font-medium text-accent mt-0.5">{roleLabel}</p>
      </div>

      <nav className="flex-1 space-y-1">
        {NAV_ITEMS.filter((item) => adminControlIsActive(item.to.replace(/^\/staff(?=\/|$)/,"/admin"),isUserFeatureOn) && (!item.caps || canAny(profile, ...item.caps)) && (!item.duty || [].concat(item.duty).some((d) => hasTag(profile, d)))).map(({ label, icon: Icon, to }) => {
          const isActive =
            to === "/staff"
              ? location.pathname === "/staff"
              : location.pathname === to || location.pathname.startsWith(to + "/");
          return (
            <button
              key={label}
              type="button"
              onClick={() => go(to)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[0.87rem] transition-colors ${
                isActive
                  ? "bg-bg-elevated text-text-primary font-medium"
                  : "text-text-secondary hover:bg-bg-panel-alt hover:text-text-primary"
              }`}
            >
              <Icon size={17} strokeWidth={1.7} />
              <span className="text-left leading-tight">{label}</span>
            </button>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={() => go("/staff/settings")}
        className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.87rem] text-text-secondary hover:bg-bg-panel-alt hover:text-text-primary"
      >
        <Settings size={17} />
        Settings
      </button>
      <button
        type="button"
        onClick={handleLogout}
        className="mt-1 flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.87rem] text-text-secondary hover:bg-bg-panel-alt hover:text-status-danger"
      >
        <LogOut size={17} />
        Log out
      </button>
    </aside>
  );
}
