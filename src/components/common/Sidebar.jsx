/**
 * Sidebar.jsx — Role-Based Side Navigation
 * Updated per DeepSeek brief:
 *  - Map removed from doctor and staff
 *  - Map removed from hospital_admin
 *  - Register Patient removed from doctor and hospital_admin
 *  - SMS removed from system_admin
 *  - Notifications added to all roles
 */

import React from "react";
import { NavLink } from "react-router-dom";
import {
  FiGrid, FiActivity, FiUsers, FiHeart,
  FiDroplet, FiBarChart2, FiSettings,
  FiTruck, FiBell, FiMapPin, FiClipboard,
  FiCalendar, FiMap, FiShield, FiBriefcase
} from "react-icons/fi";
import { useAuth } from "../../context/AuthContext";

const menus = {
  // National level — no map needed, no SMS
  system_admin: [
    { label: "Dashboard",    path: "/dashboard",    icon: <FiGrid /> },
    { label: "Hospitals",    path: "/hospitals",    icon: <FiHeart /> },
    { label: "Referrals",    path: "/referrals",    icon: <FiActivity /> },
    { label: "GIS Map",      path: "/map",          icon: <FiMap /> },
    { label: "Resources",    path: "/resources",    icon: <FiSettings /> },
    { label: "Blood Stock",  path: "/blood-stock",  icon: <FiDroplet /> },
    { label: "Analytics",    path: "/analytics",    icon: <FiBarChart2 /> },
    { label: "Notifications",path: "/notifications",icon: <FiBell /> },
    { label: "Users",        path: "/users",        icon: <FiUsers /> },
  ],
  // Facility level — no map, no patient registration, no referral creation
  hospital_admin: [
    { label: "Dashboard",        path: "/dashboard",  icon: <FiGrid /> },
    { label: "My Hospital",      path: "/hospitals",  icon: <FiHeart /> },
    { label: "Referrals",        path: "/referrals",  icon: <FiActivity /> },
    { label: "Resources",        path: "/resources",  icon: <FiSettings /> },
    { label: "Blood Bank",       path: "/blood-bank", icon: <FiDroplet /> },
    { label: "Notifications",    path: "/notifications", icon: <FiBell /> },
    { label: "Staff Management", path: "/users",      icon: <FiShield /> },
  ],
  // Doctor — creates referrals, no map, no patient registration, no resources
  doctor: [
    { label: "Dashboard",       path: "/dashboard",     icon: <FiGrid /> },
    { label: "My Referrals",    path: "/referrals",     icon: <FiActivity /> },
    { label: "New Referral",    path: "/referrals/new", icon: <FiClipboard /> },
    { label: "Blood Bank",      path: "/blood-bank",    icon: <FiDroplet /> },
    { label: "Notifications",   path: "/notifications", icon: <FiBell /> },
  ],
  // Dispatcher — map is primary tool, Nairobi + Kiambu scope
  dispatcher: [
    { label: "Dashboard",         path: "/dashboard",        icon: <FiGrid /> },
    { label: "GIS Map",           path: "/map",              icon: <FiMap /> },
    { label: "Active Referrals",  path: "/referrals",        icon: <FiActivity /> },
    { label: "Ambulance Tracking",path: "/ambulances",       icon: <FiTruck /> },
    { label: "Dispatch History",  path: "/dispatch-history", icon: <FiMapPin /> },
    { label: "Notifications",     path: "/notifications",    icon: <FiBell /> },
  ],
  // Staff — registers patients, updates resources, no map, no referrals
  staff: [
    { label: "Dashboard",          path: "/dashboard",         icon: <FiGrid /> },
    { label: "Register Patient",   path: "/patients/register", icon: <FiUsers /> },
    { label: "Appointments",       path: "/appointments",      icon: <FiCalendar /> },
    { label: "Hospital Resources", path: "/resources",         icon: <FiSettings /> },
    { label: "Blood Bank",         path: "/blood-bank",        icon: <FiDroplet /> },
    { label: "Notifications",      path: "/notifications",     icon: <FiBell /> },
  ],
};

const ROLE_META = {
  system_admin:   { label: "System Admin",   color: "#60a5fa" },
  hospital_admin: { label: "Hospital Admin", color: "#34d399" },
  doctor:         { label: "Doctor",         color: "#a78bfa" },
  dispatcher:     { label: "Dispatcher",     color: "#fbbf24" },
  staff:          { label: "Hospital Staff", color: "#f87171" },
};

const Sidebar = () => {
  const { user } = useAuth();
  const menuItems = menus[user?.role] || menus.staff;
  const meta      = ROLE_META[user?.role] || { label: user?.role, color: "#9ca3af" };

  return (
    <aside style={styles.sidebar}>
      <div style={styles.roleBadgeWrap}>
        <FiShield size={11} style={{ marginRight: 5, color: meta.color, flexShrink: 0 }} />
        <span style={{ ...styles.roleBadgeText, color: meta.color }}>{meta.label}</span>
      </div>
      <nav style={styles.nav}>
        <p style={styles.menuLabel}>MENU</p>
        {menuItems.map((item) => (
          <NavLink
            key={item.path + item.label}
            to={item.path}
            style={({ isActive }) => ({
              ...styles.navLink,
              ...(isActive ? styles.navLinkActive : {}),
            })}
          >
            <span style={styles.navIcon}>{item.icon}</span>
            <span style={styles.navText}>{item.label}</span>
          </NavLink>
        ))}
      </nav>
      <div style={styles.sidebarFooter}>
        <p style={styles.versionText}>AfyaLink AI v1.0</p>
      </div>
    </aside>
  );
};

const styles = {
  sidebar:       { width:"240px", minHeight:"calc(100vh - 60px)", backgroundColor:"#1a3a5c", display:"flex", flexDirection:"column", justifyContent:"space-between", position:"fixed", top:"60px", left:0, bottom:0, zIndex:99, overflowY:"auto" },
  roleBadgeWrap: { display:"flex", alignItems:"center", padding:"10px 16px", borderBottom:"1px solid rgba(255,255,255,0.08)" },
  roleBadgeText: { fontSize:"0.72rem", fontWeight:700, textTransform:"uppercase", letterSpacing:"0.06em", backgroundColor:"rgba(255,255,255,0.08)", padding:"2px 10px", borderRadius:20 },
  nav:           { padding:"10px 12px 20px", flex:1 },
  menuLabel:     { fontSize:"0.68rem", fontWeight:700, color:"rgba(255,255,255,0.35)", letterSpacing:"0.1em", padding:"0 10px", marginBottom:"6px", marginTop:"2px" },
  navLink:       { display:"flex", alignItems:"center", gap:"10px", padding:"9px 12px", borderRadius:"8px", color:"rgba(255,255,255,0.65)", textDecoration:"none", fontSize:"0.88rem", fontWeight:500, marginBottom:"2px", transition:"all 0.15s ease" },
  navLinkActive: { backgroundColor:"rgba(255,255,255,0.12)", color:"#ffffff" },
  navIcon:       { fontSize:"1rem", flexShrink:0 },
  navText:       { whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" },
  sidebarFooter: { padding:"14px 16px", borderTop:"1px solid rgba(255,255,255,0.08)" },
  versionText:   { fontSize:"0.72rem", color:"rgba(255,255,255,0.25)", margin:0, textAlign:"center" },
};

export default Sidebar;
