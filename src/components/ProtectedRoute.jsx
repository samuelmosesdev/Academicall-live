import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LoadingState } from "./ui";
import { matchesRequiredRole } from "../lib/roles";

function homeForRole(role) {
  if (role === "admin") return "/admin";
  if (role === "support" || role === "manager" || role === "editor") return "/staff";
  return "/home";
}

export default function ProtectedRoute({ children, requiredRole }) {
  const { user, profile, profileReady, loading } = useAuth();
  const location = useLocation();

  if (loading || (user && !profileReady)) {
    return <LoadingState message="Checking your session…" />;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  const role = profile?.role || user?.role || "user";
  const isStaff = role === "admin" || role === "support" || role === "manager" || role === "editor";
  if (!profile && !isStaff) {
    return <Navigate to="/complete-profile" replace />;
  }

  const isStudentSide = role === "user" || role === "courseRep" || role === "newsAgent" || role === "aspirant";
  const verified = Boolean((profile && profile.emailVerified) || (user && user.emailVerified));
  const needsEmailVerification = isStudentSide && !verified;
  const needsProfileSetup = isStudentSide && verified && !(profile && profile.profileComplete);
  const onboardingDone = !isStudentSide || (verified && profile && profile.profileComplete);

  // Staff / staff created by admin must set their own password first
  const needsPasswordChange = Boolean(profile?.mustChangePassword);
  if (needsPasswordChange && location.pathname !== "/change-password") {
    return <Navigate to="/change-password" replace />;
  }
  if (!needsPasswordChange && location.pathname === "/change-password") {
    return <Navigate to={homeForRole(role)} replace />;
  }

  if (needsEmailVerification && location.pathname !== "/verify-email") {
    return <Navigate to="/verify-email" replace />;
  }

  if (needsProfileSetup && location.pathname !== "/complete-profile") {
    return <Navigate to="/complete-profile" replace />;
  }

  if (
    onboardingDone &&
    (location.pathname === "/verify-email" ||
      location.pathname === "/complete-profile")
  ) {
    return <Navigate to={homeForRole(role)} replace />;
  }

  if (requiredRole && !matchesRequiredRole(profile || { role }, requiredRole)) {
    return <Navigate to={homeForRole(role)} replace />;
  }

  // Suspended staff
  if (
    (role === "support" || role === "manager" || role === "editor") &&
    profile.status === "suspended" &&
    location.pathname !== "/login"
  ) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6 text-center text-sm text-text-secondary">
        Your staff account is suspended. Contact an administrator.
      </div>
    );
  }

  return children;
}
