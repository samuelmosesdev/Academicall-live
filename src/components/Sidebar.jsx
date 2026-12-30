import { useFeatures } from "../lib/features";
import { adminControlIsActive } from "../lib/featureAvailability";
import { Fragment, useEffect, useRef } from "react";
import {
  LayoutDashboard,
  Users,
  UserCog,
  FileText,
  ClipboardList,
  BookOpen,
  Wallet,
  Megaphone,
  Settings,
  LogOut,
  ClipboardCheck,
  ScrollText,
  MessageSquare,
  Bell,
  GraduationCap,
  Newspaper,
  ShieldCheck,
  FolderArchive,
  Feather,
  Compass,
  Building2,
  GalleryHorizontalEnd,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const NAV_ITEMS = [
 {section:'Overview',label:'Dashboard',icon:LayoutDashboard,to:'/admin'},
 {label:'Staff HQ',icon:MessageSquare,to:'/admin/staff-chat'},
 {label:'Responsibilities',icon:ClipboardCheck,to:'/admin/responsibilities'},
 {section:'People & access',label:'Users',icon:Users,to:'/admin/users'},
 {label:'Staff',icon:UserCog,to:'/admin/staff'},
 {label:'Staff access',icon:ShieldCheck,to:'/admin/access'},
 {label:'Aspirants',icon:Compass,to:'/admin/aspirants'},
 {label:'Aspirant Houses',icon:Building2,to:'/admin/houses'},
 {section:'Learning & content',label:'Dashboard board',icon:GalleryHorizontalEnd,to:'/admin/board'},
 {label:'Documents',icon:FileText,to:'/admin/documents'},
 {label:'Document Center',icon:FolderArchive,to:'/admin/files'},
 {label:'Academics',icon:GraduationCap,to:'/admin/academics'},
 {label:'Course import',icon:BookOpen,to:'/admin/courses'},
 {label:'UTME bank',icon:ClipboardList,to:'/admin/utme-bank'},
 {label:'CBT Builder',icon:ClipboardList,to:'/admin/cbt-builder'},
 {label:'Announcements',icon:Megaphone,to:'/admin/announcements'},
 {label:'Dept Feeds',icon:Megaphone,to:'/admin/feeds'},
 {section:'Revenue',label:'Payments & Subscription',icon:Wallet,to:'/admin/payments'},
 {label:'Access cards',icon:Wallet,to:'/admin/access-cards'},
 {label:'Feature access',icon:ShieldCheck,to:'/admin/feature-access'},
 {section:'Operations',label:'Requests',icon:ClipboardCheck,to:'/admin/requests'},
 {label:'Notifications',icon:Bell,to:'/admin/notifications'},
 {label:'Activity',icon:ScrollText,to:'/admin/activity'},
 {label:'Governance',icon:UserCog,to:'/admin/governance'},
 {label:'Audit Log',icon:ScrollText,to:'/admin/audit-log'},
 {label:'Activity log',icon:ScrollText,to:'/admin/activity-log'},
 {label:'News desk',icon:Newspaper,to:'/news/desk'},
 {label:'Secretariat',icon:Feather,to:'/secretariat'},
 {label:'Settings',icon:Settings,to:'/admin/settings'},
];

export default function Sidebar({ onNavigate }) {
  const { isUserFeatureOn } = useFeatures();
  const location = useLocation();
  const aside = useRef(null);
  useEffect(()=>{
    const active=aside.current?.querySelector('[aria-current="page"]');
    if(active&&aside.current){const parent=aside.current;const top=active.offsetTop;if(top<parent.scrollTop||top+active.offsetHeight>parent.scrollTop+parent.clientHeight)parent.scrollTop=Math.max(0,top-parent.clientHeight*.35);}
  },[location.pathname]);
  const navigate = useNavigate();
  const { logout } = useAuth();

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
    <aside ref={aside} className="sidebar-ink flex h-full w-[16.5rem] shrink-0 flex-col overflow-y-auto px-3 pb-5 pt-7">
      <div className="px-3 pb-6">
        <img src="/brand/logo-horizontal-reversed.png" alt="Academicall" className="h-[22px] w-auto" />
      </div>

      <nav className="flex-1 space-y-1">
        {NAV_ITEMS.filter(item=>adminControlIsActive(item.to,isUserFeatureOn)).map(({ label, icon: Icon, to, section }) => {
          const isActive =
            to === "/admin"
              ? location.pathname === "/admin"
              : location.pathname === to || location.pathname.startsWith(to + "/");
          return (
            <Fragment key={to}>{section && <p className="sidebar-section-label">{section}</p>}<button
              aria-current={isActive ? "page" : undefined}
              key={label}
              type="button"
              onClick={() => go(to)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[0.87rem] transition-colors ${
                isActive
                  ? "nav-item-active"
                  : "text-text-secondary hover:bg-bg-panel-alt hover:text-text-primary"
              }`}
            >
              <Icon size={17} strokeWidth={1.7} />
              <span className="text-left leading-tight">{label}</span>
            </button></Fragment>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={handleLogout}
        className="sidebar-admin-logout mt-4 flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.87rem] text-[#ff9d95] hover:bg-white/5"
      >
        <LogOut size={17} />
        Log out
      </button>
    </aside>
  );
}