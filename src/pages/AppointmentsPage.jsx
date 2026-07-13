/**
 * AppointmentsPage.jsx — /appointments
 * --------------------------------------
 * Hospital Staff appointment management page.
 * Currently a structured placeholder with mock data.
 *
 * Full implementation will include:
 *  - View today's appointment queue
 *  - Schedule new appointments
 *  - Update appointment status
 *  - Patient check-in management
 */

import React, { useState } from "react";
import {
  Container, Row, Col, Card, Table,
  Badge, Button, Form, InputGroup
} from "react-bootstrap";
import {
  FiCalendar, FiSearch, FiPlus,
  FiClock, FiUser, FiCheckCircle,
  FiXCircle, FiAlertCircle
} from "react-icons/fi";
import AppNavbar from "../components/common/Navbar";
import Sidebar   from "../components/common/Sidebar";
import { useAuth } from "../context/AuthContext";
import { HOSPITALS } from "../data/mockData";

// ─────────────────────────────────────────
// MOCK APPOINTMENTS
// API INTEGRATION: replace with GET /api/appointments/?hospital=id&date=today
// ─────────────────────────────────────────
const MOCK_APPOINTMENTS = [
  { id:"APT-001", patient:"James Mwangi",    time:"08:00 AM", doctor:"Dr. Peter Njoroge",  type:"Follow-up",       status:"Completed" },
  { id:"APT-002", patient:"Amina Ochieng",   time:"08:30 AM", doctor:"Dr. Lucy Muthoni",   type:"Consultation",    status:"Completed" },
  { id:"APT-003", patient:"Peter Kamau",     time:"09:00 AM", doctor:"Dr. Peter Njoroge",  type:"Post-op Review",  status:"In Progress" },
  { id:"APT-004", patient:"Grace Njeri",     time:"09:30 AM", doctor:"Dr. Lucy Muthoni",   type:"New Patient",     status:"Waiting" },
  { id:"APT-005", patient:"Samuel Otieno",   time:"10:00 AM", doctor:"Dr. Peter Njoroge",  type:"Consultation",    status:"Waiting" },
  { id:"APT-006", patient:"Fatuma Hassan",   time:"10:30 AM", doctor:"Dr. Lucy Muthoni",   type:"Follow-up",       status:"Scheduled" },
  { id:"APT-007", patient:"David Kipchoge",  time:"11:00 AM", doctor:"Dr. Peter Njoroge",  type:"Post-op Review",  status:"Scheduled" },
  { id:"APT-008", patient:"Mary Wanjiku",    time:"11:30 AM", doctor:"Dr. Lucy Muthoni",   type:"New Patient",     status:"Scheduled" },
  { id:"APT-009", patient:"John Otieno",     time:"02:00 PM", doctor:"Dr. Peter Njoroge",  type:"Consultation",    status:"Scheduled" },
  { id:"APT-010", patient:"Rose Kamau",      time:"02:30 PM", doctor:"Dr. Lucy Muthoni",   type:"Follow-up",       status:"Cancelled" },
];

const STATUS_META = {
  "Completed":    { bg:"success",   label:"Completed",    icon:<FiCheckCircle size={11}/> },
  "In Progress":  { bg:"primary",   label:"In Progress",  icon:<FiClock size={11}/> },
  "Waiting":      { bg:"warning",   label:"Waiting",      icon:<FiClock size={11}/> },
  "Scheduled":    { bg:"secondary", label:"Scheduled",    icon:<FiCalendar size={11}/> },
  "Cancelled":    { bg:"danger",    label:"Cancelled",    icon:<FiXCircle size={11}/> },
};

const today = new Date().toLocaleDateString("en-KE", {
  weekday:"long", year:"numeric", month:"long", day:"numeric"
});

const AppointmentsPage = () => {
  const { getHospitalId } = useAuth();
  const myHospital = HOSPITALS.find((h) => h.id === getHospitalId());
  const [search,       setSearch]       = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [appointments, setAppointments] = useState(MOCK_APPOINTMENTS);

  // Quick stats
  const stats = {
    total:      appointments.length,
    completed:  appointments.filter((a) => a.status === "Completed").length,
    waiting:    appointments.filter((a) => a.status === "Waiting").length,
    inProgress: appointments.filter((a) => a.status === "In Progress").length,
  };

  // Filtered
  const filtered = appointments.filter((a) => {
    const matchSearch = !search ||
      a.patient.toLowerCase().includes(search.toLowerCase()) ||
      a.doctor.toLowerCase().includes(search.toLowerCase());
    const matchStatus = !filterStatus || a.status === filterStatus;
    return matchSearch && matchStatus;
  });

  // Update status
  const updateStatus = (id, newStatus) => {
    setAppointments((prev) =>
      prev.map((a) => a.id === id ? { ...a, status: newStatus } : a)
    );
  };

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
                <h2 style={st.pageTitle}>Appointments</h2>
                <p style={st.pageSubtitle}>
                  {myHospital?.name} · {today}
                </p>
              </div>
              <Button style={st.addBtn} className="d-flex align-items-center gap-2">
                <FiPlus size={15}/> New Appointment
              </Button>
            </div>

            {/* Stats */}
            <Row className="g-3 mb-4">
              {[
                { label:"Total Today",   value:stats.total,      color:"#2563a8", bg:"#eaf0fb" },
                { label:"Completed",     value:stats.completed,  color:"#16a34a", bg:"#dcfce7" },
                { label:"In Progress",   value:stats.inProgress, color:"#2563a8", bg:"#eaf0fb" },
                { label:"Waiting",       value:stats.waiting,    color:"#d97706", bg:"#fef3e2" },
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
                  <Col xs={12} md={6}>
                    <InputGroup>
                      <InputGroup.Text style={st.searchAddon}>
                        <FiSearch size={14}/>
                      </InputGroup.Text>
                      <Form.Control
                        placeholder="Search by patient or doctor..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        style={{ fontSize:"0.87rem", borderColor:"#e5e7eb", height:38 }}
                      />
                    </InputGroup>
                  </Col>
                  <Col xs={6} md={3}>
                    <Form.Select
                      style={st.filterSelect}
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                    >
                      <option value="">All Statuses</option>
                      {Object.keys(STATUS_META).map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </Form.Select>
                  </Col>
                  <Col xs={6} md={3} className="text-end">
                    <Button variant="outline-secondary" size="sm" style={st.clearBtn}
                      onClick={() => { setSearch(""); setFilterStatus(""); }}>
                      Clear
                    </Button>
                  </Col>
                </Row>
              </Card.Body>
            </Card>

            {/* Appointments table */}
            <Card style={st.tableCard}>
              <Card.Header style={st.tableHeader}>
                Showing <strong>{filtered.length}</strong> of {appointments.length} appointments
              </Card.Header>
              <Card.Body style={{ padding:0 }}>
                <div style={{ overflowX:"auto" }}>
                  <Table hover style={{ marginBottom:0, fontSize:"0.85rem" }}>
                    <thead style={st.thead}>
                      <tr>
                        <th>ID</th>
                        <th>Time</th>
                        <th>Patient</th>
                        <th>Doctor</th>
                        <th>Type</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.length === 0 ? (
                        <tr>
                          <td colSpan={7} style={st.emptyRow}>
                            No appointments match your search.
                          </td>
                        </tr>
                      ) : (
                        filtered.map((apt) => {
                          const meta = STATUS_META[apt.status] || STATUS_META["Scheduled"];
                          return (
                            <tr key={apt.id} style={{ verticalAlign:"middle" }}>
                              <td style={st.aptId}>{apt.id}</td>
                              <td>
                                <span style={st.timeChip}>
                                  <FiClock size={11} style={{ marginRight:4 }}/>
                                  {apt.time}
                                </span>
                              </td>
                              <td>
                                <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                                  <div style={st.avatar}>
                                    <FiUser size={12} color="#2563a8"/>
                                  </div>
                                  <span style={{ fontWeight:500, color:"#1f2937" }}>{apt.patient}</span>
                                </div>
                              </td>
                              <td style={{ color:"#6b7280", fontSize:"0.83rem" }}>{apt.doctor}</td>
                              <td>
                                <span style={st.typeChip}>{apt.type}</span>
                              </td>
                              <td>
                                <Badge bg={meta.bg} style={{ fontSize:"0.72rem", padding:"3px 9px" }}>
                                  {apt.status}
                                </Badge>
                              </td>
                              <td>
                                <div style={{ display:"flex", gap:4 }}>
                                  {apt.status === "Waiting" && (
                                    <Button size="sm" style={st.actionBtnGreen}
                                      onClick={() => updateStatus(apt.id, "In Progress")}>
                                      Check In
                                    </Button>
                                  )}
                                  {apt.status === "In Progress" && (
                                    <Button size="sm" style={st.actionBtnBlue}
                                      onClick={() => updateStatus(apt.id, "Completed")}>
                                      Complete
                                    </Button>
                                  )}
                                  {apt.status === "Scheduled" && (
                                    <Button size="sm" style={st.actionBtnOrange}
                                      onClick={() => updateStatus(apt.id, "Waiting")}>
                                      Arrive
                                    </Button>
                                  )}
                                  {!["Completed","Cancelled"].includes(apt.status) && (
                                    <Button size="sm" style={st.actionBtnRed}
                                      onClick={() => updateStatus(apt.id, "Cancelled")}>
                                      Cancel
                                    </Button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </Table>
                </div>
              </Card.Body>
            </Card>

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
  statValue:    { fontSize:"1.6rem", fontWeight:700, margin:0, marginTop:2 },
  filterCard:   { border:"1px solid #e5e7eb", borderRadius:10, boxShadow:"0 1px 4px rgba(0,0,0,0.05)", backgroundColor:"#fff" },
  searchAddon:  { backgroundColor:"#f8fafc", borderColor:"#e5e7eb", color:"#9ca3af" },
  filterSelect: { fontSize:"0.87rem", borderColor:"#e5e7eb", height:38, borderRadius:7 },
  clearBtn:     { fontSize:"0.78rem", borderRadius:7, borderColor:"#e5e7eb", color:"#6b7280" },
  tableCard:    { border:"1px solid #e5e7eb", borderRadius:10, boxShadow:"0 1px 4px rgba(0,0,0,0.05)", overflow:"hidden", backgroundColor:"#fff" },
  tableHeader:  { backgroundColor:"#f8fafc", borderBottom:"1px solid #e5e7eb", fontSize:"0.83rem", color:"#6b7280", padding:"10px 16px" },
  thead:        { backgroundColor:"#f8fafc", fontSize:"0.73rem", textTransform:"uppercase", letterSpacing:"0.04em", color:"#6b7280" },
  emptyRow:     { textAlign:"center", padding:"40px", color:"#9ca3af" },
  aptId:        { fontFamily:"monospace", color:"#2563a8", fontWeight:600, fontSize:"0.8rem" },
  timeChip:     { display:"inline-flex", alignItems:"center", backgroundColor:"#f0f4f8", color:"#374151", fontSize:"0.8rem", fontWeight:600, padding:"3px 9px", borderRadius:20, border:"1px solid #e5e7eb" },
  avatar:       { width:26, height:26, borderRadius:"50%", backgroundColor:"#eaf0fb", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 },
  typeChip:     { fontSize:"0.75rem", backgroundColor:"#f3f4f6", color:"#374151", padding:"2px 8px", borderRadius:20, fontWeight:500, border:"1px solid #e5e7eb" },
  actionBtnGreen:  { fontSize:"0.73rem", borderRadius:6, padding:"2px 10px", backgroundColor:"#16a34a", border:"none", color:"#fff", fontWeight:600 },
  actionBtnBlue:   { fontSize:"0.73rem", borderRadius:6, padding:"2px 10px", backgroundColor:"#2563a8", border:"none", color:"#fff", fontWeight:600 },
  actionBtnOrange: { fontSize:"0.73rem", borderRadius:6, padding:"2px 10px", backgroundColor:"#d97706", border:"none", color:"#fff", fontWeight:600 },
  actionBtnRed:    { fontSize:"0.73rem", borderRadius:6, padding:"2px 10px", backgroundColor:"#dc2626", border:"none", color:"#fff", fontWeight:600 },
};

export default AppointmentsPage;
