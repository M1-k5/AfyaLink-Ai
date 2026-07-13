/**
 * DispatchHistory.jsx — /dispatch-history
 * -----------------------------------------
 * Dispatcher-only page showing history of all dispatches
 * in the Nairobi + Kiambu region.
 *
 * Features:
 *  1. Summary stats (Total, Completed, Active, Cancelled)
 *  2. Filterable dispatch history table
 *  3. Search by patient, ambulance or hospital
 *
 * API INTEGRATION: replace with GET /api/dispatches/?region=Nairobi,Kiambu
 */

import React, { useState, useMemo } from "react";
import {
  Container, Row, Col, Card, Table,
  Badge, InputGroup, Form, Button
} from "react-bootstrap";
import {
  FiTruck, FiSearch, FiCheckCircle,
  FiAlertCircle, FiClock, FiMapPin
} from "react-icons/fi";
import AppNavbar from "../components/common/Navbar";
import Sidebar   from "../components/common/Sidebar";

// ─────────────────────────────────────────
// MOCK DISPATCH HISTORY
// API INTEGRATION: replace with GET /api/dispatches/
// ─────────────────────────────────────────
const MOCK_DISPATCHES = [
  {
    id: "DSP-001", ambulance: "Nairobi Central Unit 1", ambulanceId: "AMB-01",
    patient: "James Mwangi", referralId: "REF-001",
    from: "Ruiru Sub-County Hospital", to: "Kenyatta National Hospital",
    status: "Completed", dispatchedAt: "2026-06-24T08:32:00Z",
    arrivedAt: "2026-06-24T08:51:00Z", responseTime: "19 min",
    crew: "John Kamau, Mary Wanjiku",
  },
  {
    id: "DSP-002", ambulance: "Westlands Unit 2", ambulanceId: "AMB-02",
    patient: "Grace Njeri", referralId: "REF-004",
    from: "Thika Level 5 Hospital", to: "Kenyatta National Hospital",
    status: "Active", dispatchedAt: "2026-06-24T07:05:00Z",
    arrivedAt: null, responseTime: "En route",
    crew: "Peter Ochieng, Fatuma Ali",
  },
  {
    id: "DSP-003", ambulance: "Karen Unit 4", ambulanceId: "AMB-04",
    patient: "Mary Wanjiku", referralId: "REF-008",
    from: "Thika Level 5 Hospital", to: "Aga Khan University Hospital",
    status: "Completed", dispatchedAt: "2026-06-24T06:50:00Z",
    arrivedAt: "2026-06-24T07:14:00Z", responseTime: "24 min",
    crew: "Samuel Otieno, Grace Mwangi",
  },
  {
    id: "DSP-004", ambulance: "Thika Road Unit 3", ambulanceId: "AMB-03",
    patient: "Peter Kamau", referralId: "REF-010",
    from: "Ruiru Sub-County Hospital", to: "Kenyatta National Hospital",
    status: "Active", dispatchedAt: "2026-06-24T11:35:00Z",
    arrivedAt: null, responseTime: "En route",
    crew: "Kevin Mwenda, Esther Wanjiru",
  },
  {
    id: "DSP-005", ambulance: "Kiambu Unit 5", ambulanceId: "AMB-05",
    patient: "David Kipchoge", referralId: "REF-007",
    from: "Gatundu Sub-County Hospital", to: "Karen Hospital",
    status: "Completed", dispatchedAt: "2026-06-22T09:05:00Z",
    arrivedAt: "2026-06-22T09:26:00Z", responseTime: "21 min",
    crew: "John Kamau, Mary Akinyi",
  },
  {
    id: "DSP-006", ambulance: "Ruiru Unit 7", ambulanceId: "AMB-07",
    patient: "Samuel Otieno", referralId: "REF-005",
    from: "Ruiru Sub-County Hospital", to: "MP Shah Hospital",
    status: "Cancelled", dispatchedAt: "2026-06-23T11:05:00Z",
    arrivedAt: null, responseTime: "N/A",
    crew: "Peter Ochieng",
  },
  {
    id: "DSP-007", ambulance: "Nairobi Central Unit 1", ambulanceId: "AMB-01",
    patient: "Peter Kamau", referralId: "REF-003",
    from: "Gatundu Sub-County Hospital", to: "Nairobi Hospital",
    status: "Completed", dispatchedAt: "2026-06-23T14:05:00Z",
    arrivedAt: "2026-06-23T14:29:00Z", responseTime: "24 min",
    crew: "Samuel Otieno, Grace Mwangi",
  },
];

// ─────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────
const timeAgo = (iso) => {
  if (!iso) return "—";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};

const formatTime = (iso) => {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-KE", {
    day: "2-digit", month: "short",
    hour: "2-digit", minute: "2-digit",
  });
};

const StatusBadge = ({ status }) => {
  const map = {
    Completed: "success",
    Active:    "primary",
    Cancelled: "secondary",
  };
  return <Badge bg={map[status] || "secondary"} style={{ fontSize: "0.73rem" }}>{status}</Badge>;
};

// ─────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────
const DispatchHistory = () => {
  const [search,       setSearch]       = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  const stats = useMemo(() => ({
    total:     MOCK_DISPATCHES.length,
    completed: MOCK_DISPATCHES.filter((d) => d.status === "Completed").length,
    active:    MOCK_DISPATCHES.filter((d) => d.status === "Active").length,
    cancelled: MOCK_DISPATCHES.filter((d) => d.status === "Cancelled").length,
  }), []);

  const filtered = useMemo(() => MOCK_DISPATCHES.filter((d) => {
    const matchSearch = !search ||
      d.patient.toLowerCase().includes(search.toLowerCase()) ||
      d.ambulance.toLowerCase().includes(search.toLowerCase()) ||
      d.from.toLowerCase().includes(search.toLowerCase()) ||
      d.to.toLowerCase().includes(search.toLowerCase());
    const matchStatus = !filterStatus || d.status === filterStatus;
    return matchSearch && matchStatus;
  }), [search, filterStatus]);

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
                <h2 style={st.pageTitle}>Dispatch History</h2>
                <p style={st.pageSubtitle}>
                  Nairobi & Kiambu region · All ambulance dispatches
                </p>
              </div>
            </div>

            {/* Stats */}
            <Row className="g-3 mb-4">
              {[
                { label:"Total Dispatches", value:stats.total,     color:"#2563a8", bg:"#eaf0fb", icon:<FiTruck/> },
                { label:"Completed",        value:stats.completed, color:"#16a34a", bg:"#dcfce7", icon:<FiCheckCircle/> },
                { label:"Active",           value:stats.active,    color:"#d97706", bg:"#fef3e2", icon:<FiClock/> },
                { label:"Cancelled",        value:stats.cancelled, color:"#6b7280", bg:"#f3f4f6", icon:<FiAlertCircle/> },
              ].map((s, i) => (
                <Col xs={6} md={3} key={i}>
                  <Card style={{ ...st.statCard, borderTop:`3px solid ${s.color}` }}>
                    <Card.Body style={st.statBody}>
                      <div style={{ ...st.statIcon, color:s.color, backgroundColor:s.bg }}>{s.icon}</div>
                      <div>
                        <p style={st.statLabel}>{s.label}</p>
                        <p style={{ ...st.statValue, color:s.color }}>{s.value}</p>
                      </div>
                    </Card.Body>
                  </Card>
                </Col>
              ))}
            </Row>

            {/* Filters */}
            <Card style={st.filterCard} className="mb-3">
              <Card.Body style={{ padding:"12px 16px" }}>
                <Row className="g-2 align-items-center">
                  <Col xs={12} md={7}>
                    <InputGroup>
                      <InputGroup.Text style={st.searchAddon}><FiSearch size={14}/></InputGroup.Text>
                      <Form.Control
                        placeholder="Search by patient, ambulance or hospital..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        style={{ fontSize:"0.87rem", borderColor:"#e5e7eb", height:38 }}
                      />
                    </InputGroup>
                  </Col>
                  <Col xs={6} md={3}>
                    <Form.Select style={st.filterSelect} value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}>
                      <option value="">All Statuses</option>
                      <option value="Active">Active</option>
                      <option value="Completed">Completed</option>
                      <option value="Cancelled">Cancelled</option>
                    </Form.Select>
                  </Col>
                  <Col xs={6} md={2} className="text-end">
                    <Button variant="outline-secondary" size="sm" style={st.clearBtn}
                      onClick={() => { setSearch(""); setFilterStatus(""); }}>
                      Clear
                    </Button>
                  </Col>
                </Row>
              </Card.Body>
            </Card>

            {/* Table */}
            <Card style={st.tableCard}>
              <Card.Header style={st.tableHeader}>
                Showing <strong>{filtered.length}</strong> of {MOCK_DISPATCHES.length} dispatches
              </Card.Header>
              <Card.Body style={{ padding:0 }}>
                <div style={{ overflowX:"auto" }}>
                  <Table hover style={{ marginBottom:0, fontSize:"0.84rem" }}>
                    <thead style={st.thead}>
                      <tr>
                        <th>ID</th>
                        <th>Ambulance</th>
                        <th>Patient</th>
                        <th>From → To</th>
                        <th>Crew</th>
                        <th>Dispatched</th>
                        <th>Arrived</th>
                        <th>Response</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.length === 0 ? (
                        <tr>
                          <td colSpan={9} style={st.emptyRow}>
                            No dispatches match your search.
                          </td>
                        </tr>
                      ) : (
                        filtered.map((d) => (
                          <tr key={d.id} style={{ verticalAlign:"middle" }}>
                            <td style={st.dispatchId}>{d.id}</td>
                            <td>
                              <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                                <FiTruck size={13} color="#0e9f8e"/>
                                <span style={{ fontWeight:500, fontSize:"0.83rem" }}>{d.ambulance}</span>
                              </div>
                            </td>
                            <td style={{ fontWeight:500 }}>{d.patient}</td>
                            <td style={st.muted}>
                              <div>{d.from}</div>
                              <div style={{ color:"#2563a8" }}>→ {d.to}</div>
                            </td>
                            <td style={st.muted}>{d.crew}</td>
                            <td style={st.muted}>{formatTime(d.dispatchedAt)}</td>
                            <td style={st.muted}>{formatTime(d.arrivedAt)}</td>
                            <td>
                              <span style={{
                                fontSize:"0.78rem", fontWeight:700,
                                color: d.status==="Completed"?"#16a34a":d.status==="Active"?"#d97706":"#9ca3af"
                              }}>
                                {d.responseTime}
                              </span>
                            </td>
                            <td><StatusBadge status={d.status}/></td>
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
    </div>
  );
};

const st = {
  appWrapper:   { display:"flex", flexDirection:"column", minHeight:"100vh", backgroundColor:"#f0f4f8" },
  bodyWrapper:  { display:"flex", flex:1 },
  mainContent:  { flex:1, padding:"28px 24px", marginLeft:"240px", backgroundColor:"#f0f4f8" },
  pageHeader:   { marginBottom:24, paddingBottom:16, borderBottom:"1px solid #e5e7eb" },
  pageTitle:    { fontSize:"1.4rem", fontWeight:700, color:"#1f2937", marginBottom:2 },
  pageSubtitle: { fontSize:"0.87rem", color:"#6b7280", margin:0 },
  statCard:     { border:"1px solid #e5e7eb", borderRadius:10, boxShadow:"0 1px 4px rgba(0,0,0,0.06)", backgroundColor:"#fff" },
  statBody:     { display:"flex", alignItems:"center", gap:14, padding:"16px 18px" },
  statIcon:     { width:42, height:42, borderRadius:10, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 },
  statLabel:    { fontSize:"0.74rem", color:"#6b7280", fontWeight:600, textTransform:"uppercase", letterSpacing:"0.04em", margin:0 },
  statValue:    { fontSize:"1.4rem", fontWeight:700, margin:0, marginTop:1 },
  filterCard:   { border:"1px solid #e5e7eb", borderRadius:10, boxShadow:"0 1px 4px rgba(0,0,0,0.05)", backgroundColor:"#fff" },
  searchAddon:  { backgroundColor:"#f8fafc", borderColor:"#e5e7eb", color:"#9ca3af" },
  filterSelect: { fontSize:"0.87rem", borderColor:"#e5e7eb", height:38, borderRadius:7 },
  clearBtn:     { fontSize:"0.78rem", borderRadius:7, borderColor:"#e5e7eb", color:"#6b7280" },
  tableCard:    { border:"1px solid #e5e7eb", borderRadius:10, boxShadow:"0 1px 4px rgba(0,0,0,0.05)", overflow:"hidden", backgroundColor:"#fff" },
  tableHeader:  { backgroundColor:"#f8fafc", borderBottom:"1px solid #e5e7eb", fontSize:"0.83rem", color:"#6b7280", padding:"10px 16px" },
  thead:        { backgroundColor:"#f8fafc", fontSize:"0.73rem", textTransform:"uppercase", letterSpacing:"0.04em", color:"#6b7280" },
  dispatchId:   { fontFamily:"monospace", color:"#2563a8", fontWeight:600, fontSize:"0.8rem" },
  muted:        { color:"#6b7280", fontSize:"0.82rem" },
  emptyRow:     { textAlign:"center", padding:"40px", color:"#9ca3af" },
};

export default DispatchHistory;
