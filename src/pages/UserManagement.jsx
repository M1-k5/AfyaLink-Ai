/**
 * UserManagement.jsx — /users
 * -----------------------------
 * Admin-only page for managing system users.
 *
 * Features:
 *  1. Stats cards (Total, Active, Inactive, by Role)
 *  2. Users table with search + filter by role/status
 *  3. Add New User modal
 *  4. Edit User modal
 *  5. Deactivate / Reactivate user toggle
 *
 * API INTEGRATION:
 *  - GET    /api/users/          → fetch all users
 *  - POST   /api/users/          → create user
 *  - PATCH  /api/users/:id/      → update user
 *  - DELETE /api/users/:id/      → deactivate user
 */

import React, { useState, useMemo } from "react";
import {
  Container, Row, Col, Card, Table, Button,
  Badge, Modal, Form, InputGroup, Spinner
} from "react-bootstrap";
import {
  FiUsers, FiUserPlus, FiEdit2, FiSearch,
  FiCheckCircle, FiXCircle, FiShield,
  FiUser, FiMail, FiPhone, FiAlertCircle,
  FiEye, FiEyeOff
} from "react-icons/fi";
import { toast } from "react-toastify";
import AppNavbar from "../components/common/Navbar";
import Sidebar   from "../components/common/Sidebar";

// ─────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────
const ROLES = ["admin", "doctor", "dispatcher", "staff"];

const ROLE_LABELS = {
  admin:      "Admin",
  doctor:     "Doctor",
  dispatcher: "Dispatcher",
  staff:      "Hospital Staff",
};

const ROLE_COLORS = {
  admin:      { bg: "#eaf0fb", color: "#2563a8" },
  doctor:     { bg: "#e6f7f5", color: "#0e9f8e" },
  dispatcher: { bg: "#fef3e2", color: "#d97706" },
  staff:      { bg: "#f0fdf4", color: "#16a34a" },
};

const HOSPITALS = [
  "Kenyatta National Hospital",
  "Nairobi Hospital",
  "Aga Khan University Hospital",
  "MP Shah Hospital",
  "Kiambu Level 5 Hospital",
  "Thika Level 5 Hospital",
  "Ruiru Sub-County Hospital",
  "Gatundu Sub-County Hospital",
  "Karen Hospital",
  "Gertrude's Children's Hospital",
];

// ─────────────────────────────────────────
// MOCK USERS
// API INTEGRATION: replace with GET /api/users/
// ─────────────────────────────────────────
const INITIAL_USERS = [
  { id: "USR-001", name: "Dr. Admin Kamau",     email: "admin@afyalink.ke",      phone: "+254700111001", role: "admin",      hospital: "Kenyatta National Hospital",   status: "active",   joinedAt: "2025-01-10T08:00:00Z" },
  { id: "USR-002", name: "Dr. Achieng Otieno",  email: "achieng@knh.or.ke",      phone: "+254711222002", role: "doctor",     hospital: "Kenyatta National Hospital",   status: "active",   joinedAt: "2025-02-14T08:00:00Z" },
  { id: "USR-003", name: "Dr. Samuel Njoroge",  email: "njoroge@kiambu.go.ke",   phone: "+254722333003", role: "doctor",     hospital: "Kiambu Level 5 Hospital",      status: "active",   joinedAt: "2025-03-01T08:00:00Z" },
  { id: "USR-004", name: "James Dispatcher",    email: "james@afyalink.ke",      phone: "+254733444004", role: "dispatcher", hospital: "Kenyatta National Hospital",   status: "active",   joinedAt: "2025-03-15T08:00:00Z" },
  { id: "USR-005", name: "Faith Mwangi",        email: "faith@gatundu.go.ke",    phone: "+254744555005", role: "doctor",     hospital: "Gatundu Sub-County Hospital",  status: "active",   joinedAt: "2025-04-01T08:00:00Z" },
  { id: "USR-006", name: "Grace Receptionist",  email: "grace@mpshah.org",       phone: "+254755666006", role: "staff",      hospital: "MP Shah Hospital",             status: "active",   joinedAt: "2025-04-10T08:00:00Z" },
  { id: "USR-007", name: "Dr. Paul Githinji",   email: "paul@agakhan.org",       phone: "+254766777007", role: "doctor",     hospital: "Aga Khan University Hospital", status: "inactive", joinedAt: "2025-05-01T08:00:00Z" },
  { id: "USR-008", name: "Mary Staff Wanjiku",  email: "mary@karen.org",         phone: "+254777888008", role: "staff",      hospital: "Karen Hospital",               status: "active",   joinedAt: "2025-05-20T08:00:00Z" },
  { id: "USR-009", name: "John Dispatcher",     email: "john.d@afyalink.ke",     phone: "+254788999009", role: "dispatcher", hospital: "Thika Level 5 Hospital",       status: "inactive", joinedAt: "2025-06-01T08:00:00Z" },
  { id: "USR-010", name: "Dr. Esther Waweru",   email: "esther@nairobi.org",     phone: "+254799000010", role: "doctor",     hospital: "Nairobi Hospital",             status: "active",   joinedAt: "2025-06-10T08:00:00Z" },
];

// ─────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────
const formatDate = (iso) =>
  new Date(iso).toLocaleDateString("en-KE", {
    day: "2-digit", month: "short", year: "numeric",
  });

const FieldError = ({ message }) =>
  message ? (
    <p style={{ fontSize: "0.76rem", color: "#dc2626", marginTop: 4, marginBottom: 0, display: "flex", alignItems: "center", gap: 4 }}>
      <FiAlertCircle size={11} /> {message}
    </p>
  ) : null;

// ─────────────────────────────────────────
// ROLE BADGE
// ─────────────────────────────────────────
const RoleBadge = ({ role }) => {
  const s = ROLE_COLORS[role] || { bg: "#f3f4f6", color: "#6b7280" };
  return (
    <span style={{
      backgroundColor: s.bg, color: s.color,
      fontSize: "0.72rem", fontWeight: 700,
      padding: "3px 10px", borderRadius: 20,
      border: `1px solid ${s.color}33`,
    }}>
      {ROLE_LABELS[role] || role}
    </span>
  );
};

// ─────────────────────────────────────────
// STATUS BADGE
// ─────────────────────────────────────────
const StatusBadge = ({ status }) => (
  <Badge
    bg={status === "active" ? "success" : "secondary"}
    style={{ fontSize: "0.72rem", padding: "3px 9px" }}
  >
    {status === "active" ? "Active" : "Inactive"}
  </Badge>
);

// ─────────────────────────────────────────
// USER FORM MODAL (Add + Edit)
// ─────────────────────────────────────────
const UserFormModal = ({ show, onClose, onSave, editUser }) => {
  const isEdit = !!editUser;

  const emptyForm = {
    name: "", email: "", phone: "",
    role: "doctor", hospital: HOSPITALS[0],
    password: "", confirmPassword: "",
  };

  const [form,         setForm]         = useState(isEdit ? { ...editUser, password: "", confirmPassword: "" } : emptyForm);
  const [errors,       setErrors]       = useState({});
  const [loading,      setLoading]      = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const set = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim())  e.name  = "Full name is required.";
    if (!form.email.trim()) e.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Enter a valid email.";
    if (!form.phone.trim()) e.phone = "Phone number is required.";
    else if (!/^(\+254|0)[17]\d{8}$/.test(form.phone)) e.phone = "Enter a valid Kenyan number.";
    if (!isEdit) {
      if (!form.password)              e.password = "Password is required.";
      else if (form.password.length < 8) e.password = "Password must be at least 8 characters.";
      if (form.password !== form.confirmPassword) e.confirmPassword = "Passwords do not match.";
    }
    return e;
  };

  const handleSave = async () => {
    const e = validate();
    if (Object.keys(e).length > 0) { setErrors(e); return; }
    setLoading(true);
    try {
      // API INTEGRATION:
      // isEdit
      //   ? await api.patch(`/users/${editUser.id}/`, form)
      //   : await api.post("/users/", form)
      await new Promise((r) => setTimeout(r, 1300));
      onSave({
        ...form,
        id:       isEdit ? editUser.id : `USR-${String(Date.now()).slice(-3)}`,
        status:   isEdit ? editUser.status : "active",
        joinedAt: isEdit ? editUser.joinedAt : new Date().toISOString(),
      });
      toast.success(`User ${isEdit ? "updated" : "created"} successfully!`);
      onClose();
    } catch {
      toast.error("Failed to save user. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal show={show} onHide={onClose} centered size="md" scrollable>
      <Modal.Header closeButton style={st.modalHeader}>
        <Modal.Title style={st.modalTitle}>
          {isEdit
            ? <><FiEdit2 size={15} style={{ marginRight: 8 }} />Edit User</>
            : <><FiUserPlus size={15} style={{ marginRight: 8 }} />Add New User</>
          }
        </Modal.Title>
      </Modal.Header>

      <Modal.Body style={{ padding: 24 }}>
        <Row className="g-3">

          {/* Full Name */}
          <Col xs={12}>
            <Form.Label style={st.label}>Full Name <span style={st.req}>*</span></Form.Label>
            <InputGroup>
              <InputGroup.Text style={st.inputAddon}><FiUser size={14} /></InputGroup.Text>
              <Form.Control
                style={{ ...st.input, borderLeft: "none" }}
                placeholder="e.g. Dr. Jane Wambui"
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                isInvalid={!!errors.name}
              />
            </InputGroup>
            <FieldError message={errors.name} />
          </Col>

          {/* Email */}
          <Col xs={12} md={6}>
            <Form.Label style={st.label}>Email <span style={st.req}>*</span></Form.Label>
            <InputGroup>
              <InputGroup.Text style={st.inputAddon}><FiMail size={14} /></InputGroup.Text>
              <Form.Control
                type="email"
                style={{ ...st.input, borderLeft: "none" }}
                placeholder="user@hospital.go.ke"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                isInvalid={!!errors.email}
              />
            </InputGroup>
            <FieldError message={errors.email} />
          </Col>

          {/* Phone */}
          <Col xs={12} md={6}>
            <Form.Label style={st.label}>Phone <span style={st.req}>*</span></Form.Label>
            <InputGroup>
              <InputGroup.Text style={st.inputAddon}><FiPhone size={14} /></InputGroup.Text>
              <Form.Control
                style={{ ...st.input, borderLeft: "none" }}
                placeholder="+254712345678"
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
                isInvalid={!!errors.phone}
              />
            </InputGroup>
            <FieldError message={errors.phone} />
          </Col>

          {/* Role */}
          <Col xs={12} md={6}>
            <Form.Label style={st.label}>Role <span style={st.req}>*</span></Form.Label>
            <Form.Select
              style={st.input}
              value={form.role}
              onChange={(e) => set("role", e.target.value)}
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>{ROLE_LABELS[r]}</option>
              ))}
            </Form.Select>
          </Col>

          {/* Hospital */}
          <Col xs={12} md={6}>
            <Form.Label style={st.label}>Assigned Hospital <span style={st.req}>*</span></Form.Label>
            <Form.Select
              style={st.input}
              value={form.hospital}
              onChange={(e) => set("hospital", e.target.value)}
            >
              {HOSPITALS.map((h) => (
                <option key={h} value={h}>{h}</option>
              ))}
            </Form.Select>
          </Col>

          {/* Password fields — only for new users */}
          {!isEdit && (
            <>
              <Col xs={12} md={6}>
                <Form.Label style={st.label}>Password <span style={st.req}>*</span></Form.Label>
                <div style={{ position: "relative" }}>
                  <Form.Control
                    type={showPassword ? "text" : "password"}
                    style={{ ...st.input, paddingRight: 38 }}
                    placeholder="Min. 8 characters"
                    value={form.password}
                    onChange={(e) => set("password", e.target.value)}
                    isInvalid={!!errors.password}
                  />
                  <button
                    type="button"
                    style={st.eyeBtn}
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <FiEyeOff size={14} /> : <FiEye size={14} />}
                  </button>
                </div>
                <FieldError message={errors.password} />
              </Col>

              <Col xs={12} md={6}>
                <Form.Label style={st.label}>Confirm Password <span style={st.req}>*</span></Form.Label>
                <Form.Control
                  type="password"
                  style={st.input}
                  placeholder="Repeat password"
                  value={form.confirmPassword}
                  onChange={(e) => set("confirmPassword", e.target.value)}
                  isInvalid={!!errors.confirmPassword}
                />
                <FieldError message={errors.confirmPassword} />
              </Col>
            </>
          )}

          {/* Edit notice */}
          {isEdit && (
            <Col xs={12}>
              <div style={st.editNotice}>
                <FiShield size={13} style={{ marginRight: 6, flexShrink: 0 }} />
                To change this user's password, use the "Reset Password" option from the user actions menu.
              </div>
            </Col>
          )}

        </Row>
      </Modal.Body>

      <Modal.Footer style={st.modalFooter}>
        <Button variant="outline-secondary" style={st.cancelBtn} onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button
          style={st.saveBtn}
          onClick={handleSave}
          disabled={loading}
          className="d-flex align-items-center gap-2"
        >
          {loading
            ? <><Spinner as="span" animation="border" size="sm" /> Saving...</>
            : <><FiCheckCircle size={14} /> {isEdit ? "Save Changes" : "Create User"}</>
          }
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

// ─────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────
const UserManagement = () => {
  const [users,        setUsers]        = useState(INITIAL_USERS);
  const [search,       setSearch]       = useState("");
  const [filterRole,   setFilterRole]   = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [editUser,     setEditUser]     = useState(null);

  // Stats
  const stats = useMemo(() => ({
    total:      users.length,
    active:     users.filter((u) => u.status === "active").length,
    inactive:   users.filter((u) => u.status === "inactive").length,
    doctors:    users.filter((u) => u.role === "doctor").length,
    admins:     users.filter((u) => u.role === "admin").length,
    dispatchers:users.filter((u) => u.role === "dispatcher").length,
    staff:      users.filter((u) => u.role === "staff").length,
  }), [users]);

  // Filtered users
  const filtered = useMemo(() => users.filter((u) => {
    const matchSearch = !search ||
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      u.hospital.toLowerCase().includes(search.toLowerCase());
    const matchRole   = !filterRole   || u.role   === filterRole;
    const matchStatus = !filterStatus || u.status === filterStatus;
    return matchSearch && matchRole && matchStatus;
  }), [users, search, filterRole, filterStatus]);

  // Save user (add or edit)
  const handleSave = (saved) => {
    setUsers((prev) => {
      const exists = prev.find((u) => u.id === saved.id);
      if (exists) return prev.map((u) => u.id === saved.id ? saved : u);
      return [saved, ...prev];
    });
  };

  // Toggle active/inactive
  const handleToggleStatus = (user) => {
    const newStatus = user.status === "active" ? "inactive" : "active";
    setUsers((prev) =>
      prev.map((u) => u.id === user.id ? { ...u, status: newStatus } : u)
    );
    toast.success(
      `${user.name} has been ${newStatus === "active" ? "reactivated" : "deactivated"}.`
    );
  };

  return (
    <div style={st.appWrapper}>
      <AppNavbar />
      <div style={st.bodyWrapper}>
        <Sidebar />
        <main style={st.mainContent}>
          <Container fluid>

            {/* PAGE HEADER */}
            <div style={st.pageHeader}>
              <div>
                <h2 style={st.pageTitle}>User Management</h2>
                <p style={st.pageSubtitle}>Manage system users, roles and access levels</p>
              </div>
              <Button
                style={st.addBtn}
                onClick={() => setShowAddModal(true)}
                className="d-flex align-items-center gap-2"
              >
                <FiUserPlus size={15} /> Add New User
              </Button>
            </div>

            {/* STAT CARDS */}
            <Row className="g-3 mb-4">
              {[
                { label: "Total Users",   value: stats.total,       color: "#2563a8", bg: "#eaf0fb", icon: <FiUsers size={18} /> },
                { label: "Active",        value: stats.active,      color: "#16a34a", bg: "#dcfce7", icon: <FiCheckCircle size={18} /> },
                { label: "Inactive",      value: stats.inactive,    color: "#9ca3af", bg: "#f3f4f6", icon: <FiXCircle size={18} /> },
                { label: "Doctors",       value: stats.doctors,     color: "#0e9f8e", bg: "#e6f7f5", icon: <FiUser size={18} /> },
                { label: "Dispatchers",   value: stats.dispatchers, color: "#d97706", bg: "#fef3e2", icon: <FiShield size={18} /> },
                { label: "Hospital Staff",value: stats.staff,       color: "#7c3aed", bg: "#f5f3ff", icon: <FiUsers size={18} /> },
              ].map((s, i) => (
                <Col xs={6} md={4} xl={2} key={i}>
                  <Card style={{ ...st.statCard, borderTop: `3px solid ${s.color}` }}>
                    <Card.Body style={st.statBody}>
                      <div style={{ ...st.statIcon, color: s.color, backgroundColor: s.bg }}>{s.icon}</div>
                      <div>
                        <p style={st.statLabel}>{s.label}</p>
                        <p style={{ ...st.statValue, color: s.color }}>{s.value}</p>
                      </div>
                    </Card.Body>
                  </Card>
                </Col>
              ))}
            </Row>

            {/* SEARCH + FILTERS */}
            <Card style={st.filterCard} className="mb-3">
              <Card.Body style={{ padding: "12px 16px" }}>
                <Row className="g-2 align-items-center">
                  <Col xs={12} md={5}>
                    <InputGroup>
                      <InputGroup.Text style={st.searchAddon}><FiSearch size={14} /></InputGroup.Text>
                      <Form.Control
                        placeholder="Search by name, email or hospital..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        style={{ fontSize: "0.87rem", borderColor: "#e5e7eb", height: 38 }}
                      />
                    </InputGroup>
                  </Col>
                  <Col xs={6} md={3}>
                    <Form.Select
                      style={st.filterSelect}
                      value={filterRole}
                      onChange={(e) => setFilterRole(e.target.value)}
                    >
                      <option value="">All Roles</option>
                      {ROLES.map((r) => (
                        <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                      ))}
                    </Form.Select>
                  </Col>
                  <Col xs={6} md={3}>
                    <Form.Select
                      style={st.filterSelect}
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                    >
                      <option value="">All Statuses</option>
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </Form.Select>
                  </Col>
                  <Col xs={12} md={1} className="text-end">
                    <Button
                      variant="outline-secondary"
                      size="sm"
                      style={st.clearBtn}
                      onClick={() => { setSearch(""); setFilterRole(""); setFilterStatus(""); }}
                    >
                      Clear
                    </Button>
                  </Col>
                </Row>
              </Card.Body>
            </Card>

            {/* RESULT COUNT */}
            <p style={st.resultCount}>
              Showing <strong>{filtered.length}</strong> of {users.length} users
            </p>

            {/* USERS TABLE */}
            <Card style={st.tableCard}>
              <Card.Body style={{ padding: 0 }}>
                <div style={{ overflowX: "auto" }}>
                  <Table hover style={st.table}>
                    <thead style={st.thead}>
                      <tr>
                        <th>ID</th>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Phone</th>
                        <th>Role</th>
                        <th>Hospital</th>
                        <th>Status</th>
                        <th>Joined</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.length === 0 ? (
                        <tr>
                          <td colSpan={9} style={st.emptyRow}>
                            No users match your search.
                          </td>
                        </tr>
                      ) : (
                        filtered.map((user) => (
                          <tr key={user.id} style={st.trow}>
                            <td style={st.userId}>{user.id}</td>
                            <td style={{ fontWeight: 600, fontSize: "0.87rem", color: "#1f2937" }}>
                              {user.name}
                            </td>
                            <td style={st.muted}>{user.email}</td>
                            <td style={{ fontFamily: "monospace", fontSize: "0.82rem", color: "#4b5563" }}>
                              {user.phone}
                            </td>
                            <td><RoleBadge role={user.role} /></td>
                            <td style={st.muted}>{user.hospital}</td>
                            <td><StatusBadge status={user.status} /></td>
                            <td style={st.muted}>{formatDate(user.joinedAt)}</td>
                            <td>
                              <div style={{ display: "flex", gap: 6 }}>
                                {/* Edit */}
                                <Button
                                  variant="outline-primary"
                                  size="sm"
                                  style={st.actionBtn}
                                  onClick={() => setEditUser(user)}
                                  title="Edit user"
                                  className="d-flex align-items-center gap-1"
                                >
                                  <FiEdit2 size={12} /> Edit
                                </Button>
                                {/* Toggle status */}
                                <Button
                                  variant={user.status === "active" ? "outline-danger" : "outline-success"}
                                  size="sm"
                                  style={st.actionBtn}
                                  onClick={() => handleToggleStatus(user)}
                                  title={user.status === "active" ? "Deactivate" : "Reactivate"}
                                  className="d-flex align-items-center gap-1"
                                >
                                  {user.status === "active"
                                    ? <><FiXCircle size={12} /> Deactivate</>
                                    : <><FiCheckCircle size={12} /> Reactivate</>
                                  }
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </Table>
                </div>
              </Card.Body>
            </Card>

          </Container>
        </main>
      </div>

      {/* ADD USER MODAL */}
      {showAddModal && (
        <UserFormModal
          show={showAddModal}
          onClose={() => setShowAddModal(false)}
          onSave={handleSave}
          editUser={null}
        />
      )}

      {/* EDIT USER MODAL */}
      {editUser && (
        <UserFormModal
          show={!!editUser}
          onClose={() => setEditUser(null)}
          onSave={handleSave}
          editUser={editUser}
        />
      )}

    </div>
  );
};

// ─────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────
const st = {
  appWrapper:   { display: "flex", flexDirection: "column", minHeight: "100vh", backgroundColor: "#f0f4f8" },
  bodyWrapper:  { display: "flex", flex: 1 },
  mainContent:  { flex: 1, padding: "28px 24px", marginLeft: "240px", backgroundColor: "#f0f4f8" },
  pageHeader:   { display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 24, paddingBottom: 16, borderBottom: "1px solid #e5e7eb" },
  pageTitle:    { fontSize: "1.4rem", fontWeight: 700, color: "#1f2937", marginBottom: 2 },
  pageSubtitle: { fontSize: "0.87rem", color: "#6b7280", margin: 0 },
  addBtn:       { height: 40, fontSize: "0.88rem", fontWeight: 600, borderRadius: 8, backgroundColor: "#2563a8", border: "none", padding: "0 16px" },
  // Stats
  statCard:     { border: "1px solid #e5e7eb", borderRadius: 10, boxShadow: "0 1px 4px rgba(0,0,0,0.05)", backgroundColor: "#fff" },
  statBody:     { display: "flex", alignItems: "center", gap: 12, padding: "14px 16px" },
  statIcon:     { width: 40, height: 40, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  statLabel:    { fontSize: "0.72rem", color: "#6b7280", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em", margin: 0 },
  statValue:    { fontSize: "1.4rem", fontWeight: 700, margin: 0, lineHeight: 1.1 },
  // Filters
  filterCard:   { border: "1px solid #e5e7eb", borderRadius: 10, boxShadow: "0 1px 4px rgba(0,0,0,0.05)", backgroundColor: "#fff" },
  searchAddon:  { backgroundColor: "#f8fafc", borderColor: "#e5e7eb", color: "#9ca3af" },
  filterSelect: { fontSize: "0.87rem", borderColor: "#e5e7eb", height: 38, borderRadius: 7 },
  clearBtn:     { fontSize: "0.78rem", borderRadius: 7, borderColor: "#e5e7eb", color: "#6b7280" },
  resultCount:  { fontSize: "0.83rem", color: "#6b7280", marginBottom: 12 },
  // Table
  tableCard:    { border: "1px solid #e5e7eb", borderRadius: 10, boxShadow: "0 1px 4px rgba(0,0,0,0.05)", overflow: "hidden", backgroundColor: "#fff" },
  table:        { marginBottom: 0, fontSize: "0.85rem" },
  thead:        { backgroundColor: "#f8fafc", fontSize: "0.73rem", textTransform: "uppercase", letterSpacing: "0.04em", color: "#6b7280" },
  trow:         { verticalAlign: "middle" },
  userId:       { fontFamily: "monospace", color: "#2563a8", fontWeight: 600, fontSize: "0.8rem" },
  muted:        { color: "#6b7280", fontSize: "0.83rem" },
  emptyRow:     { textAlign: "center", padding: "40px", color: "#9ca3af" },
  actionBtn:    { fontSize: "0.75rem", borderRadius: 6, padding: "3px 9px" },
  // Modal
  modalHeader:  { borderBottom: "1px solid #e5e7eb", padding: "16px 24px" },
  modalTitle:   { fontSize: "1rem", fontWeight: 600, color: "#1f2937", display: "flex", alignItems: "center" },
  modalFooter:  { borderTop: "1px solid #e5e7eb", padding: "12px 20px", display: "flex", justifyContent: "flex-end", gap: 8 },
  label:        { fontSize: "0.78rem", fontWeight: 600, color: "#374151", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 6, display: "block" },
  req:          { color: "#dc2626" },
  input:        { fontSize: "0.9rem", borderColor: "#e5e7eb", borderRadius: 8, height: 42 },
  inputAddon:   { backgroundColor: "#f8fafc", borderColor: "#e5e7eb", color: "#9ca3af" },
  eyeBtn:       { position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "#9ca3af", cursor: "pointer", display: "flex", alignItems: "center" },
  editNotice:   { backgroundColor: "#fef9c3", border: "1px solid #fde68a", borderRadius: 8, padding: "10px 14px", fontSize: "0.82rem", color: "#854d0e", display: "flex", alignItems: "flex-start" },
  cancelBtn:    { fontSize: "0.85rem", borderRadius: 8, borderColor: "#e5e7eb", color: "#6b7280" },
  saveBtn:      { height: 40, fontSize: "0.9rem", fontWeight: 600, borderRadius: 8, backgroundColor: "#2563a8", border: "none", padding: "0 20px" },
};

export default UserManagement;
