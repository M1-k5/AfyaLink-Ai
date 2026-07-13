/**
 * Navbar.jsx — Top Navigation Bar
 * ---------------------------------
 * Shown on every protected page (above the sidebar + content).
 * Displays: App name | Role badge | User name | Logout button
 */

import React from "react";
import { Navbar, Container, Badge, Button } from "react-bootstrap";
import { FiLogOut, FiBell, FiUser } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { toast } from "react-toastify";

const roleColors = {
  admin:      { bg: "#eaf0fb", color: "#2563a8" },
  doctor:     { bg: "#e6f7f5", color: "#0e9f8e" },
  dispatcher: { bg: "#fef3e2", color: "#d97706" },
  staff:      { bg: "#fef2f2", color: "#dc2626" },
};

const AppNavbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    toast.info("Logged out successfully.");
    navigate("/login");
  };

  const roleStyle = roleColors[user?.role] || roleColors.admin;

  return (
    <Navbar style={styles.navbar} expand="lg">
      <Container fluid style={styles.container}>

        {/* Brand */}
        <Navbar.Brand style={styles.brand}>
          <span style={styles.brandIcon}>⚕</span>
          AfyaLink AI
        </Navbar.Brand>

        {/* Right side */}
        <div style={styles.rightSection}>
          {/* Role badge */}
          <span style={{ ...styles.roleBadge, backgroundColor: roleStyle.bg, color: roleStyle.color }}>
            {user?.role?.toUpperCase() || "USER"}
          </span>

          {/* User name */}
          <div style={styles.userInfo}>
            <FiUser size={14} style={{ marginRight: 5 }} />
            <span style={styles.userName}>{user?.name || "User"}</span>
          </div>

          {/* Logout */}
          <Button
            variant="outline-secondary"
            size="sm"
            onClick={handleLogout}
            style={styles.logoutBtn}
            className="d-flex align-items-center gap-1"
          >
            <FiLogOut size={14} />
            <span className="d-none d-sm-inline">Logout</span>
          </Button>
        </div>

      </Container>
    </Navbar>
  );
};

const styles = {
  navbar: {
    backgroundColor: "#ffffff",
    borderBottom: "1px solid #e5e7eb",
    height: "60px",
    position: "sticky",
    top: 0,
    zIndex: 100,
    boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
  },
  container: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    height: "100%",
    padding: "0 20px",
  },
  brand: {
    fontSize: "1.05rem",
    fontWeight: 700,
    color: "#1a3a5c",
    display: "flex",
    alignItems: "center",
    gap: "8px",
    marginRight: 0,
  },
  brandIcon: {
    fontSize: "1.2rem",
  },
  rightSection: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },
  roleBadge: {
    fontSize: "0.7rem",
    fontWeight: 700,
    padding: "3px 10px",
    borderRadius: "20px",
    letterSpacing: "0.05em",
  },
  userInfo: {
    display: "flex",
    alignItems: "center",
    fontSize: "0.87rem",
    color: "#374151",
    fontWeight: 500,
  },
  userName: {
    maxWidth: "120px",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  logoutBtn: {
    fontSize: "0.82rem",
    borderRadius: "7px",
    padding: "4px 10px",
    borderColor: "#e5e7eb",
    color: "#6b7280",
  },
};

export default AppNavbar;
