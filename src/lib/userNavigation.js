import { USER_ROUTE_FEATURES } from './featureAvailability.js';
import {
  Feather,
  LayoutDashboard,
  BookOpen,
  BookOpenText,
  ClipboardCheck,
  Library,
  Calendar,
  Bell,
  UserCircle,
  Settings,
  BookMarked,
  CalendarPlus,
  Building2,
  MessagesSquare,
  ShieldCheck,
  Newspaper,
  PenSquare,
  Compass,
  Shield,
  Target,
  MonitorCheck,
} from "lucide-react";
import { isHouseLeader, isNewsAgent, isSecretary } from "./roles.js";

const NAV_ITEMS = [
  { section: "Study" },
  { label: "Dashboard", icon: LayoutDashboard, to: "/home" },
  { label: "Courses", icon: BookOpen, to: "/courses" },
  { label: "Programme", icon: Building2, to: "/programme", badgeKey: "dept" },
  { label: "Groups", icon: MessagesSquare, to: "/groups", badgeKey: "groups" },
  { label: "Library", icon: Library, to: "/materials" },
  { label: "Vault", icon: ShieldCheck, to: "/vault" },
  { label: "News", icon: Newspaper, to: "/news" },
  { label: "News desk", icon: PenSquare, to: "/news/desk", newsAgentOnly: true },
  { label: "Secretariat", icon: Feather, to: "/secretariat", secretaryOnly: true },
  { label: "House desk", icon: Shield, to: "/house-desk", houseLeaderOnly: true },
  { label: "Practice/CBT", icon: ClipboardCheck, to: "/practice" },
  { label: "Reading Hub", icon: BookOpenText, to: "/reading-hub" },
  { label: "Reference", icon: BookMarked, to: "/reference" },
  { label: "Timetable", icon: Calendar, to: "/timetable", proOnly: true },
  { section: "Course rep", courseRepOnly: true },
  { label: "Course Rep", icon: CalendarPlus, to: "/course-rep", courseRepOnly: true },
  { section: "Account" },
  { label: "Notifications", icon: Bell, to: "/notifications", badgeKey: "notif" },
  { label: "Archived", icon: BookOpen, to: "/notifications/archived" },
  { label: "Profile", icon: UserCircle, to: "/profile" },
  { label: "Settings", icon: Settings, to: "/settings" },
];

/** Aspirants: no department, courses or materials yet. Their home is the Aspirant House. */
const ASPIRANT_NAV = [
  { section: "Admission" },
  { label: "Dashboard", icon: LayoutDashboard, to: "/home" },
  { label: "Aspirant House", icon: Compass, to: "/house", badgeKey: "house" },
  { label: "My choices", icon: Target, to: "/choices" },
  { label: "UTME CBT", icon: MonitorCheck, to: "/utme" },
  { label: "News", icon: Newspaper, to: "/news" },
  { label: "Practice/CBT", icon: ClipboardCheck, to: "/practice" },
  { label: "Vault", icon: ShieldCheck, to: "/vault" },
  { section: "Account" },
  { label: "Notifications", icon: Bell, to: "/notifications", badgeKey: "notif" },
  { label: "Archived", icon: BookOpen, to: "/notifications/archived" },
  { label: "Profile", icon: UserCircle, to: "/profile" },
  { label: "Settings", icon: Settings, to: "/settings" },
];


/** One role-aware destination list for desktop navigation and mobile More. */
export function userNavigation(profile, isOn = () => true) {
  return (profile?.role === "aspirant" ? ASPIRANT_NAV : NAV_ITEMS).filter((item) => {
    if (item.to && !isOn(USER_ROUTE_FEATURES[item.to])) return false;
    if (item.courseRepOnly) return profile?.role === "courseRep";
    if (item.newsAgentOnly) return isNewsAgent(profile);
    if (item.secretaryOnly) return isSecretary(profile);
    if (item.houseLeaderOnly) return isHouseLeader(profile);
    return true;
  });
}

export function navigationActive(destination, pathname) {
  return pathname === destination || (destination !== "/home" && destination !== "/notifications" && pathname.startsWith(destination + "/"));
}

export function bottomNavigation(profile, isOn = () => true) {
  const aspirant = profile?.role === "aspirant";
  const targets = aspirant ? [["/home", "Home"], ["/house", "House"], ["/choices", "Choices"], ["/utme", "UTME"]]
    : [["/home", "Home"], ["/programme", "Programme"], ["/materials", "Library"], ["/groups", "Groups"]];
  const available = userNavigation(profile, isOn);
  return targets.filter(([to])=>available.some(item=>item.to===to)).map(([to, label]) => ({ ...available.find((item) => item.to === to), to, label }));
}

export function activeBottomDestination(profile, pathname, isOn = () => true) {
  if (profile?.role !== "aspirant" && pathname.startsWith("/reading-hub/doc/") && isOn("materials")) return "/materials";
  return bottomNavigation(profile, isOn).find((item) => navigationActive(item.to, pathname))?.to || "/more";
}

export const destinationDescriptions = {
  "/home": "Your updates, activity and study overview.", "/courses": "Find and manage your courses.",
  "/programme": "Class updates, shared materials and schedules.", "/groups": "Conversations and study groups.",
  "/materials": "Your saved files, notes and folders.", "/vault": "Your private, protected files.",
  "/news": "Academic stories and campus updates.", "/news/desk": "Create and manage your news stories.",
  "/secretariat": "Open your assigned secretariat workspace.", "/house-desk": "Manage the houses you lead.",
  "/practice": "Practice questions and review your learning.", "/reading-hub": "Read course documents in the app.",
  "/reference": "Find reference and study resources.", "/timetable": "Plan your classes and study time.",
  "/course-rep": "Write updates, publish materials and schedule classes.", "/notifications": "Your alerts and announcements.",
  "/notifications/archived": "Revisit your archived notifications.", "/profile": "View and update your academic profile.",
  "/settings": "Manage your account preferences.", "/house": "Join conversations in your Aspirant Houses.",
  "/choices": "Choose your institutions and supplied courses.", "/utme": "Prepare with UTME practice questions.",
};
