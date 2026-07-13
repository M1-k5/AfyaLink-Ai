/**
 * ReferralUtils.jsx — Shared helpers & sub-components for Referral pages
 */
import React from "react";
import { Badge } from "react-bootstrap";

/** Severity bar with colour coding */
export const SeverityBar = ({ score }) => {
  const color =
    score >= 80 ? "#dc2626" :
    score >= 60 ? "#d97706" :
    score >= 40 ? "#2563a8" : "#16a34a";
  const label =
    score >= 80 ? "Critical" :
    score >= 60 ? "High" :
    score >= 40 ? "Medium" : "Low";
  return (
    <div style={{ minWidth: 100 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
        <span style={{ fontSize: "0.72rem", fontWeight: 600, color }}>{label}</span>
        <span style={{ fontSize: "0.72rem", color: "#9ca3af" }}>{score}%</span>
      </div>
      <div style={{ height: 5, backgroundColor: "#f3f4f6", borderRadius: 10, overflow: "hidden" }}>
        <div style={{ width: `${score}%`, height: "100%", backgroundColor: color, borderRadius: 10, transition: "width 0.3s" }} />
      </div>
    </div>
  );
};

/** Status badge with colour mapping */
export const StatusBadge = ({ status }) => {
  const map = {
    Active:    "primary",
    Pending:   "warning",
    Completed: "success",
    Rejected:  "danger",
    Accepted:  "info",
  };
  return <Badge bg={map[status] || "secondary"} style={{ fontSize: "0.75rem", padding: "4px 10px" }}>{status}</Badge>;
};

/** Priority badge */
export const PriorityBadge = ({ priority }) => {
  const map = {
    High:   { bg: "#fef2f2", color: "#dc2626", border: "#fecaca" },
    Medium: { bg: "#fef9c3", color: "#854d0e", border: "#fde68a" },
    Low:    { bg: "#dcfce7", color: "#166534", border: "#bbf7d0" },
  };
  const s = map[priority] || map.Low;
  return (
    <span style={{
      backgroundColor: s.bg, color: s.color,
      border: `1px solid ${s.border}`,
      padding: "2px 10px", borderRadius: 20,
      fontSize: "0.73rem", fontWeight: 600,
    }}>{priority}</span>
  );
};

/** Format ISO timestamp to readable string */
export const formatDate = (iso) => {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-KE", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
};

/** Calculate time ago */
export const timeAgo = (iso) => {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};
