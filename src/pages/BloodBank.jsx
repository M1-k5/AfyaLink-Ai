/**
 * BloodBank.jsx — /blood-bank
 * ----------------------------
 * Facility-level blood bank management.
 * Accessible by: hospital_admin, staff, doctor
 *
 * Features:
 *  1. Blood inventory summary for own hospital
 *  2. Update blood units per group (staff only)
 *  3. Request blood from other hospitals
 *  4. Blood shortage alerts
 *  5. Recent blood activity log
 *
 * API INTEGRATION:
 *  - GET   /api/blood-bank/?hospital=id  → fetch inventory
 *  - PATCH /api/blood-bank/:id/          → update units
 *  - POST  /api/blood-bank/request/      → request from another hospital
 */

import React, { useState, useMemo } from "react";
import {
  Container, Row, Col, Card, Table,
  Badge, Button, Form, Modal,
  InputGroup, Spinner, ProgressBar
} from "react-bootstrap";
import {
  FiDroplet, FiAlertCircle, FiCheckCircle,
  FiPlus, FiMinus, FiRefreshCw, FiSend,
  FiArrowRight, FiClock, FiInfo
} from "react-icons/fi";
import { toast } from "react-toastify";
import AppNavbar from "../components/common/Navbar";
import Sidebar   from "../components/common/Sidebar";
import { HOSPITALS } from "../data/mockData";
import { useAuth } from "../context/AuthContext";

// ─────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────
const BLOOD_GROUPS   = ["A+","A-","B+","B-","AB+","AB-","O+","O-"];
const LOW_THRESHOLD  = 5;
const WARN_THRESHOLD = 15;

// Mock blood activity log
const MOCK_ACTIVITY = [
  { id:1, action:"Received",    group:"O+",  units:10, from:"Kenya Blood Service",    time:"2026-06-24T07:00:00Z" },
  { id:2, action:"Transfused",  group:"A+",  units:2,  from:"Patient James Mwangi",  time:"2026-06-24T08:30:00Z" },
  { id:3, action:"Transfused",  group:"B+",  units:1,  from:"Patient Grace Njeri",   time:"2026-06-24T09:15:00Z" },
  { id:4, action:"Received",    group:"AB-", units:5,  from:"Nairobi Blood Bank",     time:"2026-06-23T14:00:00Z" },
  { id:5, action:"Requested",   group:"O-",  units:8,  from:"Kiambu Level 5 Hospital",time:"2026-06-23T11:00:00Z" },
  { id:6, action:"Expired",     group:"A-",  units:1,  from:"Stock expiry",           time:"2026-06-22T08:00:00Z" },
];

// ─────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────
const unitColor   = (u) => u === 0 ? "#dc2626" : u < LOW_THRESHOLD ? "#dc2626" : u < WARN_THRESHOLD ? "#d97706" : "#16a34a";
const unitBg      = (u) => u === 0 ? "#fef2f2" : u < LOW_THRESHOLD ? "#fef2f2" : u < WARN_THRESHOLD ? "#fef9c3" : "#f0fdf4";
const unitVariant = (u) => u < LOW_THRESHOLD ? "danger" : u < WARN_THRESHOLD ? "warning" : "success";

const timeAgo = (iso) => {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};

// ─────────────────────────────────────────
// BLOOD GROUP CARD
// ─────────────────────────────────────────
const BloodGroupCard = ({ group, units, onUpdate, canEdit }) => {
  const color   = unitColor(units);
  const bg      = unitBg(units);
  const pct     = Math.min(Math.round((units / 50) * 100), 100); // 50 = full stock

  return (
    <Card style={{ ...st.bgCard, border:`1px solid ${color}33`, backgroundColor: bg }}>
      <Card.Body style={{ padding:"16px 14px", textAlign:"center" }}>
        {/* Blood group label */}
        <div style={{ ...st.bgLabel, color }}>{group}</div>

        {/* Units */}
        <div style={{ ...st.bgUnits, color }}>{units}</div>
        <p style={st.bgUnitLabel}>units</p>

        {/* Progress bar */}
        <ProgressBar
          now={pct}
          variant={unitVariant(units)}
          style={{ height:5, borderRadius:10, marginBottom:8 }}
        />

        {/* Status */}
        <div style={{ ...st.bgStatus, color }}>
          {units === 0
            ? "⚠️ Out of stock"
            : units < LOW_THRESHOLD
            ? "🔴 Critical"
            : units < WARN_THRESHOLD
            ? "🟡 Low"
            : "🟢 Adequate"
          }
        </div>

        {/* Edit controls — staff only */}
        {canEdit && (
          <div style={st.editControls}>
            <button style={st.unitBtn} onClick={() => onUpdate(group, -1)} disabled={units === 0}>
              <FiMinus size={12}/>
            </button>
            <button style={{ ...st.unitBtn, backgroundColor:"#2563a8", color:"#fff" }}
              onClick={() => onUpdate(group, 1)}>
              <FiPlus size={12}/>
            </button>
          </div>
        )}
      </Card.Body>
    </Card>
  );
};

// ─────────────────────────────────────────
// REQUEST BLOOD MODAL
// ─────────────────────────────────────────
const RequestBloodModal = ({ show, onClose, myHospital, allHospitals }) => {
  const [form,    setForm]    = useState({ group:"", units:"", fromHospital:"", urgency:"Normal", notes:"" });
  const [loading, setLoading] = useState(false);

  const donorHospitals = allHospitals.filter((h) => h.id !== myHospital?.id);

  const handleRequest = async () => {
    if (!form.group || !form.units || !form.fromHospital) {
      toast.error("Please fill in all required fields.");
      return;
    }
    setLoading(true);
    // API INTEGRATION: await api.post("/blood-bank/request/", form);
    await new Promise((r) => setTimeout(r, 1200));
    toast.success(`Blood request sent to ${allHospitals.find((h) => h.id === Number(form.fromHospital))?.name}!`);
    setLoading(false);
    onClose();
  };

  return (
    <Modal show={show} onHide={onClose} centered size="md">
      <Modal.Header closeButton style={st.modalHeader}>
        <Modal.Title style={st.modalTitle}>
          <FiDroplet size={15} style={{marginRight:8, color:"#dc2626"}}/>
          Request Blood Units
        </Modal.Title>
      </Modal.Header>
      <Modal.Body style={{ padding:24 }}>
        <Row className="g-3">
          <Col xs={6}>
            <Form.Label style={st.label}>Blood Group <span style={st.req}>*</span></Form.Label>
            <Form.Select style={st.input} value={form.group}
              onChange={(e) => setForm({...form, group:e.target.value})}>
              <option value="">Select</option>
              {BLOOD_GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
            </Form.Select>
          </Col>
          <Col xs={6}>
            <Form.Label style={st.label}>Units Needed <span style={st.req}>*</span></Form.Label>
            <Form.Control type="number" min={1} style={st.input}
              placeholder="e.g. 5"
              value={form.units}
              onChange={(e) => setForm({...form, units:e.target.value})}/>
          </Col>
          <Col xs={12}>
            <Form.Label style={st.label}>Request From <span style={st.req}>*</span></Form.Label>
            <Form.Select style={st.input} value={form.fromHospital}
              onChange={(e) => setForm({...form, fromHospital:e.target.value})}>
              <option value="">— Select hospital —</option>
              {donorHospitals.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name} — {form.group ? `${h.blood[form.group] || 0} units available` : h.county}
                </option>
              ))}
            </Form.Select>
          </Col>
          <Col xs={12}>
            <Form.Label style={st.label}>Urgency</Form.Label>
            <Form.Select style={st.input} value={form.urgency}
              onChange={(e) => setForm({...form, urgency:e.target.value})}>
              {["Normal","Urgent","Emergency"].map((u) => <option key={u} value={u}>{u}</option>)}
            </Form.Select>
          </Col>
          <Col xs={12}>
            <Form.Label style={st.label}>Notes</Form.Label>
            <Form.Control as="textarea" rows={2}
              style={{...st.input, height:"auto", fontSize:"0.88rem"}}
              placeholder="Any additional notes for the request..."
              value={form.notes}
              onChange={(e) => setForm({...form, notes:e.target.value})}/>
          </Col>
        </Row>
      </Modal.Body>
      <Modal.Footer style={st.modalFooter}>
        <Button variant="outline-secondary" style={st.cancelBtn} onClick={onClose}>Cancel</Button>
        <Button style={st.submitBtn} onClick={handleRequest} disabled={loading}
          className="d-flex align-items-center gap-2">
          {loading
            ? <><Spinner as="span" animation="border" size="sm"/> Sending...</>
            : <><FiSend size={14}/> Send Request</>
          }
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

// ─────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────
const BloodBank = () => {
  const { getHospitalId, isStaff } = useAuth();
  const myHospital = HOSPITALS.find((h) => h.id === getHospitalId());

  // Local blood inventory state
  const [blood,         setBlood]         = useState(myHospital?.blood || {});
  const [showRequest,   setShowRequest]   = useState(false);
  const [refreshing,    setRefreshing]    = useState(false);

  // Stats
  const totalUnits  = Object.values(blood).reduce((a,b) => a+b, 0);
  const criticalGrps = BLOOD_GROUPS.filter((g) => (blood[g]||0) < LOW_THRESHOLD);
  const lowGrps      = BLOOD_GROUPS.filter((g) => (blood[g]||0) >= LOW_THRESHOLD && (blood[g]||0) < WARN_THRESHOLD);

  // Update units (staff only, +1 or -1)
  const handleUpdate = (group, delta) => {
    setBlood((prev) => ({
      ...prev,
      [group]: Math.max(0, (prev[group] || 0) + delta),
    }));
    // API INTEGRATION: await api.patch(`/blood-bank/${myHospital.id}/`, { group, delta });
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await new Promise((r) => setTimeout(r, 800));
    setRefreshing(false);
    toast.success("Blood inventory refreshed.");
  };

  if (!myHospital) return (
    <div style={st.appWrapper}>
      <AppNavbar/><div style={st.bodyWrapper}><Sidebar/>
      <main style={st.mainContent}>
        <div style={{ textAlign:"center", padding:"80px 20px", color:"#9ca3af" }}>
          No hospital assigned to your account.
        </div>
      </main></div>
    </div>
  );

  return (
    <div style={st.appWrapper}>
      <AppNavbar/>
      <div style={st.bodyWrapper}>
        <Sidebar/>
        <main style={st.mainContent}>
          <Container fluid>

            {/* Header */}
            <div style={st.pageHeader}>
              <div>
                <h2 style={st.pageTitle}>Blood Bank</h2>
                <p style={st.pageSubtitle}>
                  {myHospital.name} · Blood inventory management
                </p>
              </div>
              <div style={{ display:"flex", gap:8 }}>
                <Button variant="outline-secondary" style={st.refreshBtn}
                  onClick={handleRefresh} disabled={refreshing}
                  className="d-flex align-items-center gap-2">
                  <FiRefreshCw size={13} className={refreshing?"spin":""}/>
                  {refreshing ? "Refreshing..." : "Refresh"}
                </Button>
                <Button style={st.requestBtn}
                  onClick={() => setShowRequest(true)}
                  className="d-flex align-items-center gap-2">
                  <FiArrowRight size={14}/> Request Blood
                </Button>
              </div>
            </div>

            {/* Critical alert */}
            {criticalGrps.length > 0 && (
              <div style={st.criticalBanner}>
                <FiAlertCircle size={16} style={{marginRight:10, flexShrink:0, color:"#dc2626"}}/>
                <div>
                  <p style={{fontWeight:700, color:"#991b1b", margin:0, fontSize:"0.88rem"}}>
                    Critical Blood Shortage
                  </p>
                  <p style={{color:"#991b1b", margin:0, fontSize:"0.82rem"}}>
                    The following groups are critically low (under {LOW_THRESHOLD} units):{" "}
                    <strong>{criticalGrps.join(", ")}</strong>.
                    Consider requesting from nearby hospitals immediately.
                  </p>
                </div>
              </div>
            )}

            {/* Summary stats */}
            <Row className="g-3 mb-4">
              <Col xs={6} md={3}>
                <Card style={{ ...st.statCard, borderTop:"3px solid #dc2626" }}>
                  <Card.Body style={st.statBody}>
                    <p style={st.statLabel}>Total Units</p>
                    <p style={{ ...st.statValue, color:"#dc2626" }}>{totalUnits}</p>
                  </Card.Body>
                </Card>
              </Col>
              <Col xs={6} md={3}>
                <Card style={{ ...st.statCard, borderTop:"3px solid #dc2626" }}>
                  <Card.Body style={st.statBody}>
                    <p style={st.statLabel}>Critical Groups</p>
                    <p style={{ ...st.statValue, color:"#dc2626" }}>{criticalGrps.length}</p>
                  </Card.Body>
                </Card>
              </Col>
              <Col xs={6} md={3}>
                <Card style={{ ...st.statCard, borderTop:"3px solid #d97706" }}>
                  <Card.Body style={st.statBody}>
                    <p style={st.statLabel}>Low Groups</p>
                    <p style={{ ...st.statValue, color:"#d97706" }}>{lowGrps.length}</p>
                  </Card.Body>
                </Card>
              </Col>
              <Col xs={6} md={3}>
                <Card style={{ ...st.statCard, borderTop:"3px solid #16a34a" }}>
                  <Card.Body style={st.statBody}>
                    <p style={st.statLabel}>Adequate Groups</p>
                    <p style={{ ...st.statValue, color:"#16a34a" }}>
                      {BLOOD_GROUPS.filter((g) => (blood[g]||0) >= WARN_THRESHOLD).length}
                    </p>
                  </Card.Body>
                </Card>
              </Col>
            </Row>

            {/* Staff edit notice */}
            {isStaff() && (
              <div style={st.infoBanner}>
                <FiInfo size={14} style={{marginRight:8, flexShrink:0, color:"#2563a8"}}/>
                <p style={{margin:0, fontSize:"0.83rem", color:"#1e40af"}}>
                  Use the <strong>+</strong> and <strong>−</strong> buttons on each card to update blood units.
                  Changes are saved automatically.
                </p>
              </div>
            )}

            {/* Blood group cards */}
            <Row className="g-3 mb-4">
              {BLOOD_GROUPS.map((g) => (
                <Col xs={6} sm={4} md={3} key={g}>
                  <BloodGroupCard
                    group={g}
                    units={blood[g] || 0}
                    onUpdate={handleUpdate}
                    canEdit={isStaff()}
                  />
                </Col>
              ))}
            </Row>

            {/* Cross-hospital availability */}
            <Card style={st.card} className="mb-4">
              <Card.Header style={st.cardHeader}>
                <FiDroplet size={14} style={{marginRight:6}}/>
                Network Blood Availability — Nearby Hospitals
              </Card.Header>
              <Card.Body style={{ padding:0 }}>
                <div style={{ overflowX:"auto" }}>
                  <Table hover style={{ marginBottom:0, fontSize:"0.82rem" }}>
                    <thead style={st.thead}>
                      <tr>
                        <th>Hospital</th>
                        {BLOOD_GROUPS.map((g) => (
                          <th key={g} style={{ textAlign:"center", minWidth:42 }}>{g}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {HOSPITALS
                        .filter((h) => h.id !== myHospital.id)
                        .slice(0, 6)
                        .map((h) => (
                          <tr key={h.id} style={{ verticalAlign:"middle" }}>
                            <td style={{ fontWeight:600, color:"#1f2937", fontSize:"0.84rem" }}>
                              {h.name}
                              <span style={{ fontSize:"0.72rem", color:"#9ca3af", marginLeft:6 }}>
                                {h.county}
                              </span>
                            </td>
                            {BLOOD_GROUPS.map((g) => {
                              const u = h.blood[g] || 0;
                              return (
                                <td key={g} style={{ textAlign:"center" }}>
                                  <span style={{
                                    color: unitColor(u),
                                    fontWeight:700,
                                    fontSize:"0.82rem",
                                  }}>{u}</span>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                    </tbody>
                  </Table>
                </div>
              </Card.Body>
            </Card>

            {/* Activity log */}
            <Card style={st.card}>
              <Card.Header style={st.cardHeader}>
                <FiClock size={14} style={{marginRight:6}}/>
                Recent Blood Activity
              </Card.Header>
              <Card.Body style={{ padding:0 }}>
                <Table hover style={{ marginBottom:0, fontSize:"0.84rem" }}>
                  <thead style={st.thead}>
                    <tr>
                      <th>Action</th>
                      <th>Group</th>
                      <th>Units</th>
                      <th>Details</th>
                      <th>Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {MOCK_ACTIVITY.map((a) => {
                      const actionColors = {
                        Received:  { bg:"success",   label:"Received"  },
                        Transfused:{ bg:"primary",   label:"Transfused"},
                        Requested: { bg:"warning",   label:"Requested" },
                        Expired:   { bg:"danger",    label:"Expired"   },
                      };
                      const meta = actionColors[a.action] || { bg:"secondary", label:a.action };
                      return (
                        <tr key={a.id} style={{ verticalAlign:"middle" }}>
                          <td>
                            <Badge bg={meta.bg} style={{ fontSize:"0.72rem" }}>
                              {meta.label}
                            </Badge>
                          </td>
                          <td>
                            <span style={{ fontWeight:700, color: unitColor(blood[a.group]||0) }}>
                              {a.group}
                            </span>
                          </td>
                          <td style={{ fontWeight:600 }}>{a.units} units</td>
                          <td style={{ color:"#6b7280", fontSize:"0.8rem" }}>{a.from}</td>
                          <td style={{ color:"#9ca3af", fontSize:"0.78rem" }}>{timeAgo(a.time)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </Table>
              </Card.Body>
            </Card>

          </Container>
        </main>
      </div>

      {/* Request blood modal */}
      <RequestBloodModal
        show={showRequest}
        onClose={() => setShowRequest(false)}
        myHospital={myHospital}
        allHospitals={HOSPITALS}
      />
    </div>
  );
};

// ─────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────
const st = {
  appWrapper:     { display:"flex", flexDirection:"column", minHeight:"100vh", backgroundColor:"#f0f4f8" },
  bodyWrapper:    { display:"flex", flex:1 },
  mainContent:    { flex:1, padding:"28px 24px", marginLeft:"240px", backgroundColor:"#f0f4f8" },
  pageHeader:     { display:"flex", alignItems:"flex-start", justifyContent:"space-between", flexWrap:"wrap", gap:12, marginBottom:20, paddingBottom:16, borderBottom:"1px solid #e5e7eb" },
  pageTitle:      { fontSize:"1.4rem", fontWeight:700, color:"#1f2937", marginBottom:2 },
  pageSubtitle:   { fontSize:"0.87rem", color:"#6b7280", margin:0 },
  refreshBtn:     { fontSize:"0.83rem", borderRadius:8, borderColor:"#e5e7eb", color:"#6b7280", height:38, padding:"0 14px" },
  requestBtn:     { height:38, fontSize:"0.88rem", fontWeight:600, borderRadius:8, backgroundColor:"#dc2626", border:"none", padding:"0 16px" },
  criticalBanner: { display:"flex", alignItems:"flex-start", backgroundColor:"#fef2f2", border:"1px solid #fecaca", borderRadius:8, padding:"12px 16px", marginBottom:20 },
  infoBanner:     { display:"flex", alignItems:"center", backgroundColor:"#eaf0fb", border:"1px solid #bfdbfe", borderRadius:8, padding:"10px 14px", marginBottom:16 },
  statCard:       { border:"1px solid #e5e7eb", borderRadius:10, boxShadow:"0 1px 4px rgba(0,0,0,0.05)", backgroundColor:"#fff" },
  statBody:       { padding:"14px 18px" },
  statLabel:      { fontSize:"0.74rem", color:"#6b7280", fontWeight:600, textTransform:"uppercase", letterSpacing:"0.04em", margin:0 },
  statValue:      { fontSize:"1.6rem", fontWeight:700, margin:0, marginTop:2 },
  card:           { border:"1px solid #e5e7eb", borderRadius:10, boxShadow:"0 1px 4px rgba(0,0,0,0.06)", backgroundColor:"#fff" },
  cardHeader:     { backgroundColor:"#f8fafc", borderBottom:"1px solid #e5e7eb", fontSize:"0.88rem", fontWeight:600, color:"#374151", padding:"11px 18px", display:"flex", alignItems:"center", borderRadius:"10px 10px 0 0" },
  thead:          { backgroundColor:"#f8fafc", fontSize:"0.73rem", textTransform:"uppercase", letterSpacing:"0.04em", color:"#6b7280" },
  // Blood group card
  bgCard:         { border:"1px solid #e5e7eb", borderRadius:10, boxShadow:"0 1px 3px rgba(0,0,0,0.05)" },
  bgLabel:        { fontSize:"1.1rem", fontWeight:800, marginBottom:4 },
  bgUnits:        { fontSize:"2rem", fontWeight:800, lineHeight:1 },
  bgUnitLabel:    { fontSize:"0.72rem", color:"#9ca3af", margin:"2px 0 8px" },
  bgStatus:       { fontSize:"0.72rem", fontWeight:600, marginBottom:8 },
  editControls:   { display:"flex", justifyContent:"center", gap:8, marginTop:6 },
  unitBtn:        { width:28, height:28, borderRadius:"50%", border:"1px solid #e5e7eb", backgroundColor:"#f8fafc", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", color:"#374151" },
  // Modal
  modalHeader:    { borderBottom:"1px solid #e5e7eb", padding:"16px 24px" },
  modalTitle:     { fontSize:"1rem", fontWeight:600, color:"#1f2937", display:"flex", alignItems:"center" },
  modalFooter:    { borderTop:"1px solid #e5e7eb", padding:"12px 20px", display:"flex", justifyContent:"flex-end", gap:8 },
  label:          { fontSize:"0.77rem", fontWeight:600, color:"#374151", textTransform:"uppercase", letterSpacing:"0.04em", marginBottom:5, display:"block" },
  req:            { color:"#dc2626" },
  input:          { fontSize:"0.9rem", borderColor:"#e5e7eb", borderRadius:8, height:42 },
  cancelBtn:      { fontSize:"0.85rem", borderRadius:8, borderColor:"#e5e7eb", color:"#6b7280" },
  submitBtn:      { height:40, fontSize:"0.9rem", fontWeight:600, borderRadius:8, backgroundColor:"#dc2626", border:"none", padding:"0 20px" },
};

export default BloodBank;
