/**
 * NotificationsPage.jsx — /notifications
 * ----------------------------------------
 * In-app notification centre — replaces SMS module.
 * Scoped by role and hospital_id.
 *
 * API INTEGRATION:
 *  - GET  /api/notifications/         → fetch notifications
 *  - PATCH /api/notifications/:id/    → mark as read
 *  - DELETE /api/notifications/       → clear all
 */

import React, { useState, useMemo } from "react";
import {
  Container, Row, Col, Card, Button, Badge
} from "react-bootstrap";
import {
  FiBell, FiActivity, FiDroplet, FiAlertCircle,
  FiInfo, FiCheckCircle, FiTrash2, FiCheck
} from "react-icons/fi";
import { toast } from "react-toastify";
import AppNavbar from "../components/common/Navbar";
import Sidebar   from "../components/common/Sidebar";
import { MOCK_NOTIFICATIONS } from "../data/mockData";
import { useAuth } from "../context/AuthContext";

// ─────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────
const timeAgo = (iso) => {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};

const TYPE_META = {
  referral:  { icon: <FiActivity size={16}/>,    color: "#2563a8", bg: "#eaf0fb", label: "Referral"  },
  emergency: { icon: <FiAlertCircle size={16}/>, color: "#dc2626", bg: "#fef2f2", label: "Emergency" },
  blood:     { icon: <FiDroplet size={16}/>,     color: "#dc2626", bg: "#fef2f2", label: "Blood"     },
  system:    { icon: <FiInfo size={16}/>,        color: "#6b7280", bg: "#f3f4f6", label: "System"    },
};

// ─────────────────────────────────────────
// NOTIFICATION CARD
// ─────────────────────────────────────────
const NotificationCard = ({ notification, onRead, onDelete }) => {
  const meta = TYPE_META[notification.type] || TYPE_META.system;
  return (
    <Card style={{
      ...st.notifCard,
      borderLeft: `4px solid ${meta.color}`,
      opacity: notification.read ? 0.7 : 1,
      backgroundColor: notification.read ? "#fafafa" : "#ffffff",
    }}>
      <Card.Body style={st.notifBody}>
        {/* Icon */}
        <div style={{ ...st.notifIcon, color: meta.color, backgroundColor: meta.bg }}>
          {meta.icon}
        </div>

        {/* Content */}
        <div style={{ flex: 1 }}>
          <div style={st.notifHeader}>
            <span style={st.notifTitle}>{notification.title}</span>
            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
              {!notification.read && <span style={st.unreadDot}/>}
              <span style={st.notifTime}>{timeAgo(notification.createdAt)}</span>
            </div>
          </div>
          <p style={st.notifMessage}>{notification.message}</p>
          <span style={{ ...st.typeBadge, backgroundColor: meta.bg, color: meta.color }}>
            {meta.label}
          </span>
        </div>

        {/* Actions */}
        <div style={st.notifActions}>
          {!notification.read && (
            <button style={st.actionBtn} onClick={() => onRead(notification.id)} title="Mark as read">
              <FiCheck size={14}/>
            </button>
          )}
          <button style={{ ...st.actionBtn, color: "#dc2626" }} onClick={() => onDelete(notification.id)} title="Delete">
            <FiTrash2 size={14}/>
          </button>
        </div>
      </Card.Body>
    </Card>
  );
};

// ─────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────
const NotificationsPage = () => {
  const { user, getHospitalId, isSystemAdmin } = useAuth();

  // Scope notifications by role
  const initialNotifications = useMemo(() => {
    if (isSystemAdmin()) return MOCK_NOTIFICATIONS;
    const hid = getHospitalId();
    return MOCK_NOTIFICATIONS.filter(
      (n) => n.hospital_id === hid || n.hospital_id === null
    );
  }, []);

  const [notifications, setNotifications] = useState(initialNotifications);
  const [filter, setFilter] = useState("all"); // all | unread | referral | emergency | blood | system

  const filtered = useMemo(() => {
    if (filter === "unread") return notifications.filter((n) => !n.read);
    if (filter === "all")    return notifications;
    return notifications.filter((n) => n.type === filter);
  }, [notifications, filter]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markRead = (id) => {
    setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, read: true } : n));
  };

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    toast.success("All notifications marked as read.");
  };

  const deleteNotif = (id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    toast.info("Notification removed.");
  };

  const clearAll = () => {
    setNotifications([]);
    toast.info("All notifications cleared.");
  };

  const FILTER_TABS = [
    { key: "all",       label: "All",       count: notifications.length },
    { key: "unread",    label: "Unread",    count: unreadCount },
    { key: "referral",  label: "Referrals", count: notifications.filter((n) => n.type === "referral").length },
    { key: "emergency", label: "Emergency", count: notifications.filter((n) => n.type === "emergency").length },
    { key: "blood",     label: "Blood",     count: notifications.filter((n) => n.type === "blood").length },
    { key: "system",    label: "System",    count: notifications.filter((n) => n.type === "system").length },
  ];

  return (
    <div style={st.appWrapper}>
      <AppNavbar />
      <div style={st.bodyWrapper}>
        <Sidebar />
        <main style={st.mainContent}>
          <Container fluid>

            {/* Header */}
            <div style={st.pageHeader}>
              <div>
                <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                  <h2 style={st.pageTitle}>Notifications</h2>
                  {unreadCount > 0 && (
                    <span style={st.unreadBadge}>{unreadCount} unread</span>
                  )}
                </div>
                <p style={st.pageSubtitle}>In-app alerts for referrals, emergencies and system updates</p>
              </div>
              <div style={{ display:"flex", gap:8 }}>
                {unreadCount > 0 && (
                  <Button variant="outline-primary" size="sm" style={st.headerBtn}
                    onClick={markAllRead} className="d-flex align-items-center gap-1">
                    <FiCheckCircle size={13}/> Mark All Read
                  </Button>
                )}
                {notifications.length > 0 && (
                  <Button variant="outline-danger" size="sm" style={st.headerBtn}
                    onClick={clearAll} className="d-flex align-items-center gap-1">
                    <FiTrash2 size={13}/> Clear All
                  </Button>
                )}
              </div>
            </div>

            {/* Filter tabs */}
            <div style={st.filterTabs}>
              {FILTER_TABS.map((tab) => (
                <button
                  key={tab.key}
                  style={{
                    ...st.filterTab,
                    ...(filter === tab.key ? st.filterTabActive : {}),
                  }}
                  onClick={() => setFilter(tab.key)}
                >
                  {tab.label}
                  {tab.count > 0 && (
                    <span style={{
                      ...st.tabCount,
                      backgroundColor: filter === tab.key ? "#2563a8" : "#e5e7eb",
                      color: filter === tab.key ? "#ffffff" : "#6b7280",
                    }}>
                      {tab.count}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Notification list */}
            <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
              {filtered.length === 0 ? (
                <Card style={st.emptyCard}>
                  <Card.Body style={st.emptyBody}>
                    <FiBell size={40} color="#d1d5db" style={{ marginBottom:12 }}/>
                    <h5 style={{ color:"#9ca3af", fontWeight:600 }}>No notifications</h5>
                    <p style={{ color:"#9ca3af", fontSize:"0.87rem", margin:0 }}>
                      You're all caught up!
                    </p>
                  </Card.Body>
                </Card>
              ) : (
                filtered.map((n) => (
                  <NotificationCard
                    key={n.id}
                    notification={n}
                    onRead={markRead}
                    onDelete={deleteNotif}
                  />
                ))
              )}
            </div>

          </Container>
        </main>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────
const st = {
  appWrapper:    { display:"flex", flexDirection:"column", minHeight:"100vh", backgroundColor:"#f0f4f8" },
  bodyWrapper:   { display:"flex", flex:1 },
  mainContent:   { flex:1, padding:"28px 24px", marginLeft:"240px", backgroundColor:"#f0f4f8" },
  pageHeader:    { display:"flex", alignItems:"flex-start", justifyContent:"space-between", flexWrap:"wrap", gap:12, marginBottom:20, paddingBottom:16, borderBottom:"1px solid #e5e7eb" },
  pageTitle:     { fontSize:"1.4rem", fontWeight:700, color:"#1f2937", marginBottom:2 },
  pageSubtitle:  { fontSize:"0.87rem", color:"#6b7280", margin:0 },
  unreadBadge:   { fontSize:"0.72rem", fontWeight:700, backgroundColor:"#dc2626", color:"#fff", padding:"2px 8px", borderRadius:20 },
  headerBtn:     { fontSize:"0.8rem", borderRadius:7, padding:"4px 12px" },
  filterTabs:    { display:"flex", gap:6, marginBottom:16, flexWrap:"wrap" },
  filterTab:     { padding:"6px 14px", borderRadius:20, border:"1px solid #e5e7eb", backgroundColor:"#ffffff", fontSize:"0.82rem", fontWeight:500, color:"#6b7280", cursor:"pointer", display:"flex", alignItems:"center", gap:6, transition:"all 0.15s" },
  filterTabActive:{ backgroundColor:"#eaf0fb", color:"#2563a8", borderColor:"#2563a8" },
  tabCount:      { fontSize:"0.7rem", fontWeight:700, padding:"1px 6px", borderRadius:10, minWidth:18, textAlign:"center" },
  notifCard:     { border:"1px solid #e5e7eb", borderRadius:10, boxShadow:"0 1px 3px rgba(0,0,0,0.05)", transition:"box-shadow 0.15s" },
  notifBody:     { display:"flex", alignItems:"flex-start", gap:14, padding:"16px 18px" },
  notifIcon:     { width:38, height:38, borderRadius:9, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 },
  notifHeader:   { display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:4, flexWrap:"wrap", gap:6 },
  notifTitle:    { fontSize:"0.9rem", fontWeight:600, color:"#1f2937" },
  unreadDot:     { width:8, height:8, borderRadius:"50%", backgroundColor:"#dc2626", flexShrink:0 },
  notifTime:     { fontSize:"0.75rem", color:"#9ca3af" },
  notifMessage:  { fontSize:"0.85rem", color:"#4b5563", margin:"0 0 8px", lineHeight:1.5 },
  typeBadge:     { fontSize:"0.7rem", fontWeight:600, padding:"2px 8px", borderRadius:20 },
  notifActions:  { display:"flex", flexDirection:"column", gap:6, flexShrink:0 },
  actionBtn:     { background:"none", border:"1px solid #e5e7eb", borderRadius:6, padding:"4px 6px", cursor:"pointer", color:"#9ca3af", display:"flex", alignItems:"center" },
  emptyCard:     { border:"1px solid #e5e7eb", borderRadius:10, backgroundColor:"#fff" },
  emptyBody:     { padding:"60px 20px", textAlign:"center" },
};

export default NotificationsPage;
