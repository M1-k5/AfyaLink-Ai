/**
 * UsersPage.jsx — /users
 * ------------------------
 * Role-scoped user management:
 *   system_admin   → views ALL users grouped by hospital, can add Hospital Admins
 *   hospital_admin → views ONLY their hospital's users, can add doctors/staff/dispatchers
 *
 * API INTEGRATION:
 *  - GET  /api/users/              → all users (system_admin)
 *  - GET  /api/users/?hospital=id  → scoped users (hospital_admin)
 *  - POST /api/users/              → create user
 *  - PATCH /api/users/:id/         → update user
 *  - DELETE /api/users/:id/        → deactivate user
 */

import React, { useState, useMemo } from "react";
import {
  Container, Row, Col, Card, Button, Table,
  Badge, Modal, Form, InputGroup, Spinner
} from "react-bootstrap";
import {
  FiPlus, FiSearch, FiEdit2, FiUserX,
  FiUserCheck, FiShield, FiUser, FiMail,
  FiPhone, FiAlertCircle, FiCheckCircle,
  FiLock, FiEye, FiEyeOff
} from "react-icons/fi";
import { toast } from "react-toastify";
import AppNavbar from "../components/common/Navbar";
import Sidebar   from "../components/common/Sidebar";
import { HOSPITALS, TEST_USERS } from "../data/mockData";
import { useAuth } from "../context/AuthContext";

// ─────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────

// Roles system_admin can create
const SYSTEM_ADMIN_CAN_CREATE = ["hospital_admin"];

// Roles hospital_admin can create
const HOSPITAL_ADMIN_CAN_CREATE = ["doctor", "dispatcher", "staff"];

const ROLE_META = {
  system_admin:   { label: "System Admin",   color: "#2563a8", bg: "#eaf0fb" },
  hospital_admin: { label: "Hospital Admin", color: "#0e9f8e", bg: "#e6f7f5" },
  doctor:         { label: "Doctor",         color: "#7c3aed", bg: "#f3f0ff" },
  dispatcher:     { label: "Dispatcher",     color: "#d97706", bg: "#fef3e2" },
  staff:          { label: "Hospital Staff", color: "#dc2626", bg: "#fef2f2" },
};

// ─────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────
const RoleBadge = ({ role }) => {
  const m = ROLE_META[role] || { label: role, color: "#6b7280", bg: "#f3f4f6" };
  return (
    <span style={{ backgroundColor: m.bg, color: m.color, fontSize: "0.72rem", fontWeight: 700, padding: "2px 9px", borderRadius: 20, border: `1px solid ${m.color}33` }}>
      {m.label}
    </span>
  );
};

const StatusBadge = ({ active }) => (
  <Badge bg={active ? "success" : "secondary"} style={{ fontSize: "0.72rem", padding: "3px 8px" }}>
    {active ? "Active" : "Inactive"}
  </Badge>
);

const FieldErr = ({ message }) => message
  ? <p style={{ fontSize:"0.76rem", color:"#dc2626", marginTop:4, marginBottom:0, display:"flex", alignItems:"center", gap:4 }}><FiAlertCircle size={11}/>{message}</p>
  : null;

// ─────────────────────────────────────────
// ADD USER MODAL
// ─────────────────────────────────────────
const AddUserModal = ({ onClose, onAdd, allowedRoles, hospitals, currentHospitalId }) => {
  const [loading,  setLoading]  = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [form, setForm] = useState({
    name: "", email: "", phone: "", role: allowedRoles[0] || "",
    hospital_id: currentHospitalId || "", password: "",
  });
  const [errors, setErrors] = useState({});

  const set = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim())  e.name     = "Full name is required.";
    if (!form.email.trim()) e.email    = "Email is required.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Enter a valid email.";
    if (!form.role)         e.role     = "Role is required.";
    if (!form.hospital_id && form.role !== "system_admin") e.hospital_id = "Please assign a hospital.";
    if (!form.password || form.password.length < 6) e.password = "Password must be at least 6 characters.";
    return e;
  };

  const handleAdd = async () => {
    const e = validate();
    if (Object.keys(e).length > 0) { setErrors(e); return; }
    setLoading(true);
    try {
      // API INTEGRATION: await api.post("/users/", form);
      await new Promise((r) => setTimeout(r, 1200));
      const newUser = {
        id:          Date.now(),
        name:        form.name.trim(),
        email:       form.email.trim(),
        phone:       form.phone.trim(),
        role:        form.role,
        hospital_id: form.hospital_id ? Number(form.hospital_id) : null,
        active:      true,
        password:    form.password,
      };
      onAdd(newUser);
      toast.success(`${form.name} added successfully!`);
      onClose();
    } catch {
      toast.error("Failed to add user. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // If hospital_admin is creating, hospital is fixed to their own
  const hospitalFixed = !!currentHospitalId;

  return (
    <Modal show onHide={onClose} centered size="md">
      <Modal.Header closeButton style={st.modalHeader}>
        <Modal.Title style={st.modalTitle}><FiPlus size={15} style={{marginRight:8}}/>Add New User</Modal.Title>
      </Modal.Header>
      <Modal.Body style={{ padding:24 }}>
        <Row className="g-3">
          <Col xs={12}>
            <Form.Label style={st.label}>Full Name <span style={st.req}>*</span></Form.Label>
            <Form.Control style={st.input} placeholder="e.g. Dr. Jane Wanjiku"
              value={form.name} onChange={(e) => set("name",e.target.value)}/>
            <FieldErr message={errors.name}/>
          </Col>
          <Col xs={12} md={6}>
            <Form.Label style={st.label}>Email Address <span style={st.req}>*</span></Form.Label>
            <InputGroup>
              <InputGroup.Text style={st.inputAddon}><FiMail size={13}/></InputGroup.Text>
              <Form.Control style={{ ...st.input, borderLeft:"none" }} placeholder="user@hospital.go.ke"
                value={form.email} onChange={(e) => set("email",e.target.value)}/>
            </InputGroup>
            <FieldErr message={errors.email}/>
          </Col>
          <Col xs={12} md={6}>
            <Form.Label style={st.label}>Phone Number</Form.Label>
            <InputGroup>
              <InputGroup.Text style={st.inputAddon}><FiPhone size={13}/></InputGroup.Text>
              <Form.Control style={{ ...st.input, borderLeft:"none" }} placeholder="+254 7XX XXX XXX"
                value={form.phone} onChange={(e) => set("phone",e.target.value)}/>
            </InputGroup>
          </Col>
          <Col xs={12} md={hospitalFixed ? 12 : 6}>
            <Form.Label style={st.label}>Role <span style={st.req}>*</span></Form.Label>
            <Form.Select style={st.input} value={form.role} onChange={(e) => set("role",e.target.value)}>
              {allowedRoles.map((r) => (
                <option key={r} value={r}>{ROLE_META[r]?.label || r}</option>
              ))}
            </Form.Select>
            <FieldErr message={errors.role}/>
          </Col>
          {!hospitalFixed && (
            <Col xs={12} md={6}>
              <Form.Label style={st.label}>Assign Hospital <span style={st.req}>*</span></Form.Label>
              <Form.Select style={st.input} value={form.hospital_id} onChange={(e) => set("hospital_id",e.target.value)}>
                <option value="">— Select hospital —</option>
                {hospitals.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
              </Form.Select>
              <FieldErr message={errors.hospital_id}/>
            </Col>
          )}
          {hospitalFixed && (
            <Col xs={12}>
              <Form.Label style={st.label}>Hospital</Form.Label>
              <Form.Control style={{ ...st.input, backgroundColor:"#f8fafc", color:"#9ca3af" }}
                value={hospitals.find((h)=>h.id===Number(currentHospitalId))?.name || "—"} readOnly/>
              <p style={{ fontSize:"0.73rem", color:"#9ca3af", marginTop:4, marginBottom:0 }}>
                Users you add are automatically assigned to your hospital.
              </p>
            </Col>
          )}
          <Col xs={12}>
            <Form.Label style={st.label}>Temporary Password <span style={st.req}>*</span></Form.Label>
            <div style={{ position:"relative" }}>
              <Form.Control
                type={showPass ? "text" : "password"}
                style={{ ...st.input, paddingRight:42 }}
                placeholder="Min. 6 characters"
                value={form.password}
                onChange={(e) => set("password",e.target.value)}
              />
              <button type="button" onClick={() => setShowPass(!showPass)}
                style={{ position:"absolute", right:12, top:"50%", transform:"translateY(-50%)", background:"none", border:"none", color:"#9ca3af", cursor:"pointer", display:"flex", alignItems:"center" }}>
                {showPass ? <FiEyeOff size={15}/> : <FiEye size={15}/>}
              </button>
            </div>
            <FieldErr message={errors.password}/>
            <p style={{ fontSize:"0.73rem", color:"#9ca3af", marginTop:4, marginBottom:0 }}>
              The user will be prompted to change this on first login.
            </p>
          </Col>
        </Row>
      </Modal.Body>
      <Modal.Footer style={st.modalFooter}>
        <Button variant="outline-secondary" style={st.cancelBtn} onClick={onClose}>Cancel</Button>
        <Button style={st.saveBtn} onClick={handleAdd} disabled={loading}
          className="d-flex align-items-center gap-2">
          {loading?<><Spinner as="span" animation="border" size="sm"/>Adding...</>:<><FiCheckCircle size={14}/>Add User</>}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

// ─────────────────────────────────────────
// USER ROW ACTIONS
// ─────────────────────────────────────────
const UserActions = ({ user, onToggle }) => (
  <div style={{ display:"flex", gap:6 }}>
    <Button variant="outline-secondary" size="sm" style={st.actionBtn}
      onClick={() => onToggle(user.id)}
      className="d-flex align-items-center gap-1"
      title={user.active ? "Deactivate user" : "Activate user"}>
      {user.active
        ? <><FiUserX size={12}/> Deactivate</>
        : <><FiUserCheck size={12}/> Activate</>
      }
    </Button>
  </div>
);

// ─────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────
const UsersPage = () => {
  const { user: currentUser, isSystemAdmin, isHospitalAdmin, getHospitalId } = useAuth();

  // Build initial users list with active flag
  const initialUsers = useMemo(() =>
    TEST_USERS.map((u) => ({ ...u, active: true }))
  , []);

  const [users,        setUsers]        = useState(initialUsers);
  const [search,       setSearch]       = useState("");
  const [filterRole,   setFilterRole]   = useState("");
  const [filterHosp,   setFilterHosp]   = useState("");
  const [showAddModal, setShowAddModal] = useState(false);

  // Scope users by role
  const scopedUsers = useMemo(() => {
    if (isHospitalAdmin()) {
      return users.filter((u) => u.hospital_id === getHospitalId() && u.role !== "system_admin");
    }
    return users;
  }, [users]);

  // Filter
  const filteredUsers = useMemo(() => scopedUsers.filter((u) => {
    const matchSearch = u.name.toLowerCase().includes(search.toLowerCase()) ||
                        u.email.toLowerCase().includes(search.toLowerCase());
    const matchRole   = !filterRole || u.role === filterRole;
    const matchHosp   = !filterHosp || u.hospital_id === Number(filterHosp);
    return matchSearch && matchRole && matchHosp;
  }), [scopedUsers, search, filterRole, filterHosp]);

  // Stats
  const stats = useMemo(() => ({
    total:    scopedUsers.length,
    active:   scopedUsers.filter((u) => u.active).length,
    inactive: scopedUsers.filter((u) => !u.active).length,
    admins:   scopedUsers.filter((u) => ["system_admin","hospital_admin"].includes(u.role)).length,
  }), [scopedUsers]);

  const handleToggle = (id) => {
    setUsers((prev) => prev.map((u) => {
      if (u.id !== id) return u;
      const updated = { ...u, active: !u.active };
      toast.info(`${updated.name} ${updated.active ? "activated" : "deactivated"}.`);
      return updated;
    }));
  };

  const handleAdd = (newUser) => setUsers((prev) => [...prev, newUser]);

  // Hospital name lookup
  const hospitalName = (id) => HOSPITALS.find((h) => h.id === id)?.name || "—";

  // Allowed roles to create based on who is logged in
  const creatableRoles = isSystemAdmin() ? SYSTEM_ADMIN_CAN_CREATE : HOSPITAL_ADMIN_CAN_CREATE;

  // Group users by hospital for system_admin table view
  const groupedByHospital = useMemo(() => {
    if (!isSystemAdmin()) return null;
    const groups = {};
    filteredUsers.forEach((u) => {
      const key = u.hospital_id ? hospitalName(u.hospital_id) : "System Level";
      if (!groups[key]) groups[key] = [];
      groups[key].push(u);
    });
    return groups;
  }, [filteredUsers]);

  const availableRoles = isSystemAdmin()
    ? ["system_admin","hospital_admin","doctor","dispatcher","staff"]
    : ["doctor","dispatcher","staff"];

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
                <h2 style={st.pageTitle}>
                  {isSystemAdmin() ? "User Management" : "My Hospital Staff"}
                </h2>
                <p style={st.pageSubtitle}>
                  {isSystemAdmin()
                    ? "All system users — you can add Hospital Admins and assign them to facilities."
                    : "Manage your hospital's staff — doctors, dispatchers and support staff."}
                </p>
              </div>
              <Button style={st.addBtn} onClick={() => setShowAddModal(true)}
                className="d-flex align-items-center gap-2">
                <FiPlus size={15}/>
                {isSystemAdmin() ? "Add Hospital Admin" : "Add Staff Member"}
              </Button>
            </div>

            {/* Stats */}
            <Row className="g-3 mb-4">
              {[
                { label:"Total Users",  value:stats.total,    color:"#2563a8", bg:"#eaf0fb" },
                { label:"Active",       value:stats.active,   color:"#16a34a", bg:"#dcfce7" },
                { label:"Inactive",     value:stats.inactive, color:"#9ca3af", bg:"#f3f4f6" },
                { label:"Admins",       value:stats.admins,   color:"#d97706", bg:"#fef3e2" },
              ].map((s,i) => (
                <Col xs={6} md={3} key={i}>
                  <Card style={{ ...st.statCard, borderTop:`3px solid ${s.color}` }}>
                    <Card.Body style={st.statBody}>
                      <p style={st.statLabel}>{s.label}</p>
                      <p style={{ ...st.statValue, color:s.color }}>{s.value}</p>
                    </Card.Body>
                  </Card>
                </Col>
              ))}
            </Row>

            {/* Filters */}
            <Card style={st.filterCard} className="mb-3">
              <Card.Body style={{ padding:"12px 16px" }}>
                <Row className="g-2 align-items-center">
                  <Col xs={12} md={5}>
                    <InputGroup>
                      <InputGroup.Text style={st.searchAddon}><FiSearch size={14}/></InputGroup.Text>
                      <Form.Control placeholder="Search by name or email..." value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        style={{ fontSize:"0.87rem", borderColor:"#e5e7eb", height:38 }}/>
                    </InputGroup>
                  </Col>
                  <Col xs={6} md={3}>
                    <Form.Select style={st.filterSelect} value={filterRole} onChange={(e) => setFilterRole(e.target.value)}>
                      <option value="">All Roles</option>
                      {availableRoles.map((r) => (
                        <option key={r} value={r}>{ROLE_META[r]?.label || r}</option>
                      ))}
                    </Form.Select>
                  </Col>
                  {isSystemAdmin() && (
                    <Col xs={6} md={3}>
                      <Form.Select style={st.filterSelect} value={filterHosp} onChange={(e) => setFilterHosp(e.target.value)}>
                        <option value="">All Hospitals</option>
                        {HOSPITALS.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
                      </Form.Select>
                    </Col>
                  )}
                  <Col className="text-end">
                    <Button variant="outline-secondary" size="sm" style={st.clearBtn}
                      onClick={() => { setSearch(""); setFilterRole(""); setFilterHosp(""); }}>
                      Clear
                    </Button>
                  </Col>
                </Row>
              </Card.Body>
            </Card>

            {/* Users table */}
            {isSystemAdmin() && groupedByHospital ? (
              // System admin — grouped by hospital
              Object.entries(groupedByHospital).map(([hospitalName, groupUsers]) => (
                <Card key={hospitalName} style={st.tableCard} className="mb-3">
                  <Card.Header style={st.tableHeader}>
                    <FiShield size={13} style={{ marginRight:6, color:"#2563a8" }}/>
                    {hospitalName}
                    <Badge bg="secondary" style={{ marginLeft:8, fontSize:"0.7rem" }}>{groupUsers.length} users</Badge>
                  </Card.Header>
                  <Card.Body style={{ padding:0 }}>
                    <UserTable users={groupUsers} onToggle={handleToggle} showHospital={false}/>
                  </Card.Body>
                </Card>
              ))
            ) : (
              // Hospital admin — flat table
              <Card style={st.tableCard}>
                <Card.Header style={st.tableHeader}>
                  Showing <strong>{filteredUsers.length}</strong> staff members
                </Card.Header>
                <Card.Body style={{ padding:0 }}>
                  <UserTable users={filteredUsers} onToggle={handleToggle} showHospital={false}/>
                </Card.Body>
              </Card>
            )}

          </Container>
        </main>
      </div>

      {showAddModal && (
        <AddUserModal
          onClose={() => setShowAddModal(false)}
          onAdd={handleAdd}
          allowedRoles={creatableRoles}
          hospitals={HOSPITALS}
          currentHospitalId={isHospitalAdmin() ? getHospitalId() : null}
        />
      )}
    </div>
  );
};

// ─────────────────────────────────────────
// USER TABLE — reusable
// ─────────────────────────────────────────
const UserTable = ({ users, onToggle, showHospital }) => (
  <div style={{ overflowX:"auto" }}>
    <Table hover style={{ marginBottom:0, fontSize:"0.85rem" }}>
      <thead style={{ backgroundColor:"#f8fafc", fontSize:"0.73rem", textTransform:"uppercase", letterSpacing:"0.04em", color:"#6b7280" }}>
        <tr>
          <th>Name</th>
          <th>Email</th>
          <th>Role</th>
          {showHospital && <th>Hospital</th>}
          <th>Status</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        {users.length === 0 ? (
          <tr><td colSpan={showHospital?6:5} style={{ textAlign:"center", padding:40, color:"#9ca3af" }}>No users found.</td></tr>
        ) : (
          users.map((u) => (
            <tr key={u.id} style={{ verticalAlign:"middle" }}>
              <td>
                <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                  <div style={{ width:32, height:32, borderRadius:"50%", backgroundColor:ROLE_META[u.role]?.bg||"#f3f4f6", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                    <FiUser size={14} color={ROLE_META[u.role]?.color||"#6b7280"}/>
                  </div>
                  <div>
                    <p style={{ margin:0, fontWeight:600, fontSize:"0.87rem", color:"#1f2937" }}>{u.name}</p>
                    {u.phone && <p style={{ margin:0, fontSize:"0.73rem", color:"#9ca3af" }}>{u.phone}</p>}
                  </div>
                </div>
              </td>
              <td style={{ color:"#6b7280", fontSize:"0.83rem" }}>{u.email}</td>
              <td><RoleBadge role={u.role}/></td>
              {showHospital && <td style={{ color:"#6b7280", fontSize:"0.82rem" }}>{HOSPITALS.find((h)=>h.id===u.hospital_id)?.name||"System"}</td>}
              <td><StatusBadge active={u.active}/></td>
              <td><UserActions user={u} onToggle={onToggle}/></td>
            </tr>
          ))
        )}
      </tbody>
    </Table>
  </div>
);

// ─────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────
const st = {
  appWrapper:   { display:"flex", flexDirection:"column", minHeight:"100vh", backgroundColor:"#f0f4f8" },
  bodyWrapper:  { display:"flex", flex:1 },
  mainContent:  { flex:1, padding:"28px 24px", marginLeft:"240px", backgroundColor:"#f0f4f8" },
  pageHeader:   { display:"flex", alignItems:"flex-start", justifyContent:"space-between", flexWrap:"wrap", gap:12, marginBottom:24, paddingBottom:16, borderBottom:"1px solid #e5e7eb" },
  pageTitle:    { fontSize:"1.4rem", fontWeight:700, color:"#1f2937", marginBottom:2 },
  pageSubtitle: { fontSize:"0.87rem", color:"#6b7280", margin:0 },
  addBtn:       { height:40, fontSize:"0.88rem", fontWeight:600, borderRadius:8, backgroundColor:"#2563a8", border:"none", padding:"0 16px" },
  statCard:     { border:"1px solid #e5e7eb", borderRadius:10, boxShadow:"0 1px 4px rgba(0,0,0,0.05)", backgroundColor:"#fff" },
  statBody:     { padding:"14px 18px" },
  statLabel:    { fontSize:"0.74rem", color:"#6b7280", fontWeight:600, textTransform:"uppercase", letterSpacing:"0.04em", margin:0 },
  statValue:    { fontSize:"1.5rem", fontWeight:700, margin:0, marginTop:2 },
  filterCard:   { border:"1px solid #e5e7eb", borderRadius:10, boxShadow:"0 1px 4px rgba(0,0,0,0.05)", backgroundColor:"#fff" },
  searchAddon:  { backgroundColor:"#f8fafc", borderColor:"#e5e7eb", color:"#9ca3af" },
  filterSelect: { fontSize:"0.87rem", borderColor:"#e5e7eb", height:38, borderRadius:7 },
  clearBtn:     { fontSize:"0.78rem", borderRadius:7, borderColor:"#e5e7eb", color:"#6b7280" },
  tableCard:    { border:"1px solid #e5e7eb", borderRadius:10, boxShadow:"0 1px 4px rgba(0,0,0,0.05)", overflow:"hidden", backgroundColor:"#fff" },
  tableHeader:  { backgroundColor:"#f8fafc", borderBottom:"1px solid #e5e7eb", fontSize:"0.85rem", color:"#374151", fontWeight:600, padding:"10px 16px", display:"flex", alignItems:"center" },
  actionBtn:    { fontSize:"0.75rem", borderRadius:6, padding:"3px 10px", borderColor:"#e5e7eb", color:"#6b7280" },
  modalHeader:  { borderBottom:"1px solid #e5e7eb", padding:"16px 24px" },
  modalTitle:   { fontSize:"1rem", fontWeight:600, color:"#1f2937", display:"flex", alignItems:"center" },
  modalFooter:  { borderTop:"1px solid #e5e7eb", padding:"12px 20px", display:"flex", justifyContent:"flex-end", gap:8 },
  label:        { fontSize:"0.77rem", fontWeight:600, color:"#374151", textTransform:"uppercase", letterSpacing:"0.04em", marginBottom:5, display:"block" },
  req:          { color:"#dc2626" },
  input:        { fontSize:"0.9rem", borderColor:"#e5e7eb", borderRadius:8, height:42 },
  inputAddon:   { backgroundColor:"#f8fafc", borderColor:"#e5e7eb", color:"#9ca3af" },
  cancelBtn:    { fontSize:"0.85rem", borderRadius:8, borderColor:"#e5e7eb", color:"#6b7280" },
  saveBtn:      { height:40, fontSize:"0.9rem", fontWeight:600, borderRadius:8, backgroundColor:"#2563a8", border:"none", padding:"0 20px" },
};

export default UsersPage;
