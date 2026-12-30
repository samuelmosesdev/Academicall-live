import FeatureBoundary from "../components/FeatureBoundary";
import { useFeatures } from "../lib/features";
import "../mobile-navigation.css";
import { bottomNavigation, activeBottomDestination } from "../lib/userNavigation";
import MobileBottomNav from "../components/MobileBottomNav";
import "../programme-layout.css";
import { useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import UserSidebar from "../components/UserSidebar";
import UserTopbar from "../components/UserTopbar";
import {
  UserDashboardDataProvider,
  useUserDashboardData,
} from "../hooks/useUserDashboardData";

/**
 * The provider owns the single set of dashboard listeners; this shell and every
 * routed child read from it. Do not call the subscribing hook anywhere else.
 */
export default function UserLayout() {
  return (
    <UserDashboardDataProvider>
      <UserLayoutShell />
    </UserDashboardDataProvider>
  );
}

function UserLayoutShell() {
  const { isOn } = useFeatures();
  const { pathname } = useLocation();
  const programmeLayout = pathname === "/programme" || pathname.startsWith("/programme/");
  const { profile, unreadCount } = useUserDashboardData();
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const touch = useRef(null);
  const navigate = useNavigate();
  function swipeEnd(e) {
    const start=touch.current; touch.current=null;
    if(!start||e.changedTouches.length!==1)return;
    const dx=e.changedTouches[0].clientX-start.x,dy=e.changedTouches[0].clientY-start.y;
    if(Math.abs(dx)<100||Math.abs(dy)>50||window.innerWidth>1023)return;
    const items=[...bottomNavigation(profile,isOn),{to:'/more'}];
    const index=items.findIndex(i=>i.to===activeBottomDestination(profile,pathname,isOn));
    if(index>=0&&items[index+(dx<0?1:-1)])navigate(items[index+(dx<0?1:-1)].to);
  }

  return (
    <div className={`mobile-navigation-shell flex min-h-screen bg-bg-app transition-colors duration-300 ${programmeLayout ? "programme-shell" : ""}`}>
      <div className="sticky top-0 hidden h-screen lg:flex">
        <UserSidebar />
      </div>


      {menuOpen && <div className="upgrade-slide-menu" onClick={()=>setMenuOpen(false)}><div role="dialog" aria-label="Navigation menu" aria-modal="true" onClick={e=>{if(e.target.closest('a,button'))setMenuOpen(false);else e.stopPropagation();}}><button className="p-4 text-sm" onClick={()=>setMenuOpen(false)}>Close menu ×</button><UserSidebar /></div></div>}
      <div className={`flex min-w-0 flex-1 flex-col ${programmeLayout ? "programme-content" : ""}`}>
        <UserTopbar
          onMenu={()=>setMenuOpen(true)}
          profile={profile}
          unreadCount={unreadCount}
          search={search}
          onSearchChange={setSearch}
        />

        {/* More breathing room on mobile */}
        <main onTouchStart={e=>{if(e.touches.length!==1||e.target.closest('[data-exam-workspace],input,textarea,button,a,[role="slider"],.overflow-x-auto,.board'))return;touch.current={x:e.touches[0].clientX,y:e.touches[0].clientY};}} onTouchEnd={swipeEnd} className={programmeLayout ? "programme-main" : "animate-stitch-in mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 sm:px-8 sm:py-8 lg:px-10 lg:py-10"}>
          <FeatureBoundary><Outlet /></FeatureBoundary>
        </main>
      </div>
      <MobileBottomNav />
    </div>
  );
}
