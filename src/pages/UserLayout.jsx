import "../mobile-navigation.css";
import MobileBottomNav from "../components/MobileBottomNav";
import "../programme-layout.css";
import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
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
  const { pathname } = useLocation();
  const programmeLayout = pathname === "/programme" || pathname.startsWith("/programme/");
  const { profile, unreadCount } = useUserDashboardData();
  const [search, setSearch] = useState("");

  return (
    <div className={`mobile-navigation-shell flex min-h-screen bg-bg-app transition-colors duration-300 ${programmeLayout ? "programme-shell" : ""}`}>
      <div className="sticky top-0 hidden h-screen lg:flex">
        <UserSidebar />
      </div>


      <div className={`flex min-w-0 flex-1 flex-col ${programmeLayout ? "programme-content" : ""}`}>
        <UserTopbar
          profile={profile}
          unreadCount={unreadCount}
          search={search}
          onSearchChange={setSearch}
        />

        {/* More breathing room on mobile */}
        <main className={programmeLayout ? "programme-main" : "animate-stitch-in mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 sm:px-8 sm:py-8 lg:px-10 lg:py-10"}>
          <Outlet />
        </main>
      </div>
      <MobileBottomNav />
    </div>
  );
}
