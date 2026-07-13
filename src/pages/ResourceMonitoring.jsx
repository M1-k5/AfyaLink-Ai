/**
 * ResourceMonitoring.jsx — /resources
 * --------------------------------------
 * System-wide resource monitoring dashboard.
 *
 * Features:
 *  1. Overview stat cards (Beds, ICU, Blood, Ambulances)
 *  2. Hospital resource table with progress bars + blood group columns
 *  3. Quick actions (Refresh, Update, Analytics, Export)
 *  4. Alerts section (Critical + Warnings) with acknowledge
 *
 * API INTEGRATION NOTES:
 *  - GET  /api/resources/          → fetch all hospital resources
 *  - GET  /api/ambulances/         → fetch ambulance availability
 *  - POST /api/resources/:id/      → update a hospital's resources
 *  - POST /api/alerts/:id/acknowledge/ → acknowledge an alert
 */

import React, { useState, useMemo } from "react";
import {
  Container, Row, Col, Card, Table, Button,
  Badge, ProgressBar, Modal, Form, Spinner
} from "react-bootstrap";
import {
  FiRefreshCw, FiEdit2, FiBarChart2, FiDownload,
  FiAlertCircle, FiCheckCircle, FiHeart, FiDroplet,
  FiTruck, FiClock, FiBell, FiCheck
} from "react-icons/fi";
import { toast } from "react-toastify";
import AppNavbar from "../components/common/Navbar";
import Sidebar from "../components/common/Sidebar";
import { HOSPITALS } from "../data/mockData";
import { useAuth } from "../context/AuthContext";

// ─────────────────────────────────────────
// MOCK AMBULANCE DATA
// API INTEGRATION: replace with GET /api/ambulances/
// ─────────────────────────────────────────
const MOCK_AMBULANCES = [
  { id: "AMB-001", status: "Available", hospital: "Kenyatta National Hospital" },
  { id: "AMB-002", status: "Dispatched", hospital: "Thika Level 5 Hospital" },
  { id: "AMB-003", status: "Available", hospital: "Kiambu Level 5 Hospital" },
  { id: "AMB-004", status: "Maintenance", hospital: "Nairobi Hospital" },
  { id: "AMB-005", status: "Dispatched", hospital: "Ruiru Sub-County Hospital" },
  { id: "AMB-006", status: "Available", hospital: "Aga Khan University Hospital" },
  { id: "AMB-007", status: "Available", hospital: "Karen Hospital" },
  { id: "AMB-008", status: "Dispatched", hospital: "Gatundu Sub-County Hospital" },
];

// ─────────────────────────────────────────
// MOCK ALERTS
// API INTEGRATION: replace with GET /api/alerts/
// ─────────────────────────────────────────
const generateAlerts = (hospitals) => {
  const alerts = [];
  hospitals.forEach((h) => {
    const bedPct = h.beds.available / h.beds.total;
    const icuPct = h.icu.available  / h.icu.total;

    if (bedPct < 0.1) {
      alerts.push({ id: `${h.id}-bed-critical`, type: "critical", hospital: h.name, resource: "Bed Capacity", message: `Only ${h.beds.available} beds remaining (${Math.round(bedPct * 100)}% available)`, time: "15 min ago" });
    } else if (bedPct < 0.2) {
      alerts.push({ id: `${h.id}-bed-warn`, type: "warning", hospital: h.name, resource: "Bed Capacity", message: `Beds at ${Math.round(bedPct * 100)}% availability — ${h.beds.available} remaining`, time: "30 min ago" });
    }

    if (icuPct < 0.15) {
      alerts.push({ id: `${h.id}-icu-critical`, type: "critical", hospital: h.name, resource: "ICU Capacity", message: `Only ${h.icu.available} ICU beds available (${Math.round(icuPct * 100)}%)`, time: "8 min ago" });
    } else if (icuPct < 0.25) {
      alerts.push({ id: `${h.id}-icu-warn`, type: "warning", hospital: h.name, resource: "ICU Capacity", message: `ICU at ${Math.round(icuPct * 100)}% availability — monitor closely`, time: "45 min ago" });
    }

    // Low blood stock alerts
    const criticalBlood = Object.entries(h.blood).filter(([, v]) => v < 3).map(([k]) => k);
    const lowBlood      = Object.entries(h.blood).filter(([, v]) => v >= 3 && v < 6).map(([k]) => k);
    if (criticalBlood.length > 0) {
      alerts.push({ id: `${h.id}-blood-critical`, type: "critical", hospital: h.name, resource: "Blood Bank", message: `Critical shortage: ${criticalBlood.join(", ")} — immediate resupply needed`, time: "1 hr ago" });
    } else if (lowBlood.length > 0) {
      alerts.push({ id: `${h.id}-blood-warn`, type: "warning", hospital: h.name, resource: "Blood Bank", message: `Low stock: ${lowBlood.join(", ")} below 6 units`, time: "2 hrs ago" });
    }
  });
  return alerts;
};

// ─────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────
const pct        = (a, t)  => t ? Math.round((a / t) * 100) : 0;
const capVariant = (a, t)  => { const p = pct(a, t); return p > 50 ? "success" : p > 20 ? "warning" : "danger"; };
const capColor   = (a, t)  => { const p = pct(a, t); return p > 50 ? "#16a34a" : p > 20 ? "#d97706" : "#dc2626"; };
const statusLabel= (a, t)  => { const p = pct(a, t); return p > 50 ? "OK" : p > 20 ? "Low" : "Critical"; };
const bloodColor = (units) => units < 3 ? "#dc2626" : units < 6 ? "#d97706" : "#16a34a";
const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

// ─────────────────────────────────────────
// STAT CARD
// ─────────────────────────────────────────
const StatCard = ({ label, icon, color, bg, children }) => (
  <Card style={{ ...st.statCard, borderTop: `3px solid ${color}` }}>
    <Card.Body style={st.statBody}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
        <p style={st.statLabel}>{label}</p>
        <div style={{ ...st.statIcon, color, backgroundColor: bg }}>{icon}</div>
      </div>
      {children}
    </Card.Body>
  </Card>
);

// ─────────────────────────────────────────
// CAPACITY MINI BAR (used inside table)
// ─────────────────────────────────────────
const MiniBar = ({ available, total }) => (
  <div style={{ minWidth: 90 }}>
    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
      <span style={{ fontSize: "0.77rem", fontWeight: 600, color: capColor(available, total) }}>
        {available}/{total}
      </span>
      <span style={{ fontSize: "0.72rem", color: "#9ca3af" }}>{pct(available, total)}%</span>
    </div>
    <ProgressBar now={pct(available, total)} variant={capVariant(available, total)} style={{ height: 5, borderRadius: 10 }} />
  </div>
);

// ─────────────────────────────────────────
// STATUS BADGE (table)
// ─────────────────────────────────────────
const StatusBadge = ({ available, total }) => {
  const label = statusLabel(available, total);
  const map   = { OK: "success", Low: "warning", Critical: "danger" };
  return <Badge bg={map[label]} style={{ fontSize: "0.73rem", padding: "3px 10px" }}>{label}</Badge>;
};

// ─────────────────────────────────────────
// UPDATE RESOURCES MODAL
// ─────────────────────────────────────────
const UpdateModal = ({ hospitals, onClose, onSave }) => {
  const [selected, setSelected] = useState(hospitals[0]?.id || "");
  const [form,     setForm]     = useState(() => {
    const h = hospitals[0];
    return { bedsTotal: h.beds.total, bedsAvail: h.beds.available, icuTotal: h.icu.total, icuAvail: h.icu.available };
  });
  const [loading, setLoading] = useState(false);

  const handleHospitalChange = (id) => {
    setSelected(id);
    const h = hospitals.find((h) => h.id === Number(id));
    if (h) setForm({ bedsTotal: h.beds.total, bedsAvail: h.beds.available, icuTotal: h.icu.total, icuAvail: h.icu.available });
  };

  const handleSave = async () => {
    if (form.bedsAvail > form.bedsTotal) { toast.error("Available beds cannot exceed total."); return; }
    if (form.icuAvail  > form.icuTotal)  { toast.error("Available ICU cannot exceed total."); return; }
    setLoading(true);
    try {
      // API INTEGRATION: await api.patch(`/resources/${selected}/`, form);
      await new Promise((r) => setTimeout(r, 1100));
      onSave(Number(selected), form);
      toast.success("Resources updated successfully!");
      onClose();
    } catch {
      toast.error("Update failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal show onHide={onClose} centered>
      <Modal.Header closeButton style={st.modalHeader}>
        <Modal.Title style={st.modalTitle}><FiEdit2 size={15} style={{ marginRight: 8 }} />Update Resources</Modal.Title>
      </Modal.Header>
      <Modal.Body style={{ padding: 24 }}>
        <Form.Group className="mb-4">
          <Form.Label style={st.label}>Hospital</Form.Label>
          <Form.Select style={st.input} value={selected} onChange={(e) => handleHospitalChange(e.target.value)}>
            {hospitals.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
          </Form.Select>
        </Form.Group>
        <h6 style={st.modalSection}><FiHeart size={13} style={{ marginRight: 6 }} />Bed Capacity</h6>
        <Row className="g-3 mb-4">
          <Col xs={6}>
            <Form.Label style={st.label}>Total Beds</Form.Label>
            <Form.Control type="number" min={0} style={st.input} value={form.bedsTotal}
              onChange={(e) => setForm((f) => ({ ...f, bedsTotal: Number(e.target.value) }))} />
          </Col>
          <Col xs={6}>
            <Form.Label style={st.label}>Available Beds</Form.Label>
            <Form.Control type="number" min={0} style={st.input} value={form.bedsAvail}
              onChange={(e) => setForm((f) => ({ ...f, bedsAvail: Number(e.target.value) }))} />
          </Col>
        </Row>
        <h6 style={st.modalSection}><FiAlertCircle size={13} style={{ marginRight: 6 }} />ICU Capacity</h6>
        <Row className="g-3">
          <Col xs={6}>
            <Form.Label style={st.label}>Total ICU</Form.Label>
            <Form.Control type="number" min={0} style={st.input} value={form.icuTotal}
              onChange={(e) => setForm((f) => ({ ...f, icuTotal: Number(e.target.value) }))} />
          </Col>
          <Col xs={6}>
            <Form.Label style={st.label}>Available ICU</Form.Label>
            <Form.Control type="number" min={0} style={st.input} value={form.icuAvail}
              onChange={(e) => setForm((f) => ({ ...f, icuAvail: Number(e.target.value) }))} />
          </Col>
        </Row>
      </Modal.Body>
      <Modal.Footer style={st.modalFooter}>
        <Button variant="outline-secondary" style={st.cancelBtn} onClick={onClose}>Cancel</Button>
        <Button style={st.saveBtn} onClick={handleSave} disabled={loading}
          className="d-flex align-items-center gap-2">
          {loading ? <><Spinner as="span" animation="border" size="sm" /> Saving...</> : <><FiCheckCircle size={14} /> Save</>}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

// ─────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────
const ResourceMonitoring = () => {
  const { isSystemAdmin, isHospitalAdmin, getHospitalId, canEditHospital } = useAuth();

  // Scope hospitals by role:
  // system_admin   → all hospitals (read-only)
  // hospital_admin → own hospital only (editable)
  // staff          → own hospital only (editable)
  // API INTEGRATION: replace with useEffect → api.get("/resources/")
  const scopedHospitals = isSystemAdmin()
    ? HOSPITALS
    : HOSPITALS.filter((h) => h.id === getHospitalId());

  const [hospitals,    setHospitals]    = useState(scopedHospitals);
  const [ambulances]                    = useState(MOCK_AMBULANCES);
  const [alerts,       setAlerts]       = useState(() => generateAlerts(HOSPITALS));
  const [acknowledged, setAcknowledged] = useState([]);
  const [showUpdate,   setShowUpdate]   = useState(false);
  const [refreshing,   setRefreshing]   = useState(false);
  const [lastRefresh,  setLastRefresh]  = useState(new Date());

  // ── Aggregate stats ──
  const stats = useMemo(() => {
    const totalBeds  = hospitals.reduce((a, h) => a + h.beds.total,     0);
    const availBeds  = hospitals.reduce((a, h) => a + h.beds.available, 0);
    const totalICU   = hospitals.reduce((a, h) => a + h.icu.total,      0);
    const availICU   = hospitals.reduce((a, h) => a + h.icu.available,  0);
    const totalBlood = hospitals.reduce((a, h) => a + Object.values(h.blood).reduce((x, y) => x + y, 0), 0);
    const lowBloodH  = hospitals.filter((h) => Object.values(h.blood).some((v) => v < 5)).length;
    const availAmb   = ambulances.filter((a) => a.status === "Available").length;
    return { totalBeds, availBeds, totalICU, availICU, totalBlood, lowBloodH, availAmb, totalAmb: ambulances.length };
  }, [hospitals, ambulances]);

  // ── Active alerts (not acknowledged) ──
  const activeAlerts = alerts.filter((a) => !acknowledged.includes(a.id));
  const criticalCount = activeAlerts.filter((a) => a.type === "critical").length;
  const warningCount  = activeAlerts.filter((a) => a.type === "warning").length;

  // ── Handlers ──
  const handleRefresh = async () => {
    setRefreshing(true);
    // API INTEGRATION: const data = await api.get("/resources/"); setHospitals(data);
    await new Promise((r) => setTimeout(r, 1200));
    setLastRefresh(new Date());
    setRefreshing(false);
    toast.success("Resource data refreshed.");
  };

  const handleAcknowledge = (id) => {
    setAcknowledged((prev) => [...prev, id]);
    toast.info("Alert acknowledged.");
  };

  const handleAcknowledgeAll = () => {
    setAcknowledged(alerts.map((a) => a.id));
    toast.success("All alerts acknowledged.");
  };

  const handleExport = () => {
    // API INTEGRATION: trigger file download from /api/resources/export/
    toast.info("Export feature will be available after backend integration.");
  };

  const handleSaveUpdate = (hospitalId, form) => {
    setHospitals((prev) => prev.map((h) =>
      h.id === hospitalId
        ? { ...h, beds: { total: form.bedsTotal, available: form.bedsAvail }, icu: { total: form.icuTotal, available: form.icuAvail }, lastUpdated: new Date().toISOString() }
        : h
    ));
  };

  return (
    <div style={st.appWrapper}>
      <AppNavbar />
      <div style={st.bodyWrapper}>
        <Sidebar />
        <main style={st.mainContent}>
          <Container fluid>

            {/* Page header */}
            <div style={st.pageHeader}>
              <div>
                <h2 style={st.pageTitle}>
                  {isSystemAdmin() ? "Resource Monitoring" : "My Hospital Resources"}
                </h2>
                <p style={st.pageSubtitle}>
                  {isSystemAdmin()
                    ? "System-wide view — read only. Contact hospital admin to update."
                    : "Manage your hospital's beds, ICU, blood inventory and ambulances."
                  }
                  <span style={st.refreshTime}>
                    <FiClock size={11} style={{ marginRight: 4 }} />
                    Last refreshed: {lastRefresh.toLocaleTimeString("en-KE")}
                  </span>
                </p>
              </div>
              {isSystemAdmin() && (
                <span style={{ fontSize:"0.78rem", fontWeight:600, backgroundColor:"#f3f4f6", color:"#6b7280", padding:"5px 12px", borderRadius:20, border:"1px solid #e5e7eb", display:"flex", alignItems:"center", gap:5 }}>
                  🔒 Read Only
                </span>
              )}
            </div>

            {/* ── OVERVIEW STAT CARDS ── */}
            <Row className="g-3 mb-4">

              {/* Beds */}
              <Col xs={12} sm={6} xl={3}>
                <StatCard label="Total Beds" icon={<FiHeart />} color="#2563a8" bg="#eaf0fb">
                  <p style={{ ...st.bigNum, color: "#2563a8" }}>{stats.availBeds}<span style={st.bigDen}>/{stats.totalBeds}</span></p>
                  <ProgressBar now={pct(stats.availBeds, stats.totalBeds)} variant={capVariant(stats.availBeds, stats.totalBeds)} style={st.statBar} />
                  <p style={st.statNote}>Occupancy: {100 - pct(stats.availBeds, stats.totalBeds)}%</p>
                </StatCard>
              </Col>

              {/* ICU */}
              <Col xs={12} sm={6} xl={3}>
                <StatCard label="Total ICU Beds" icon={<FiAlertCircle />} color="#d97706" bg="#fef3e2">
                  <p style={{ ...st.bigNum, color: "#d97706" }}>{stats.availICU}<span style={st.bigDen}>/{stats.totalICU}</span></p>
                  <ProgressBar now={pct(stats.availICU, stats.totalICU)} variant={capVariant(stats.availICU, stats.totalICU)} style={st.statBar} />
                  <p style={st.statNote}>Occupancy: {100 - pct(stats.availICU, stats.totalICU)}%</p>
                </StatCard>
              </Col>

              {/* Blood — system_admin shows system-wide count + multi-hospital alert
                           hospital_admin/staff shows own hospital count + low group alert */}
              <Col xs={12} sm={6} xl={3}>
                <StatCard label="Blood Units" icon={<FiDroplet />} color="#dc2626" bg="#fef2f2">
                  <p style={{ ...st.bigNum, color: "#dc2626" }}>{stats.totalBlood}</p>
                  <p style={st.statNote}>
                    {isSystemAdmin()
                      ? stats.lowBloodH > 0
                        ? <span style={{ color: "#dc2626", fontWeight: 600 }}><FiAlertCircle size={12} style={{ marginRight: 3 }} />{stats.lowBloodH} hospitals with low stock</span>
                        : <span style={{ color: "#16a34a" }}><FiCheckCircle size={12} style={{ marginRight: 3 }} />All blood banks stocked</span>
                      : (() => {
                          const lowGroups = hospitals[0]
                            ? Object.entries(hospitals[0].blood).filter(([,v]) => v < 5).map(([g]) => g)
                            : [];
                          return lowGroups.length > 0
                            ? <span style={{ color: "#dc2626", fontWeight: 600 }}><FiAlertCircle size={12} style={{ marginRight: 3 }} />Low: {lowGroups.join(", ")}</span>
                            : <span style={{ color: "#16a34a" }}><FiCheckCircle size={12} style={{ marginRight: 3 }} />All groups stocked</span>;
                        })()
                    }
                  </p>
                </StatCard>
              </Col>

              {/* Ambulances */}
              <Col xs={12} sm={6} xl={3}>
                <StatCard label="Ambulances" icon={<FiTruck />} color="#0e9f8e" bg="#e6f7f5">
                  <p style={{ ...st.bigNum, color: "#0e9f8e" }}>{stats.availAmb}<span style={st.bigDen}>/{stats.totalAmb}</span></p>
                  <ProgressBar now={pct(stats.availAmb, stats.totalAmb)} variant="info" style={st.statBar} />
                  <p style={st.statNote}>
                    {ambulances.filter((a) => a.status === "Dispatched").length} dispatched ·{" "}
                    {ambulances.filter((a) => a.status === "Maintenance").length} in maintenance
                  </p>
                </StatCard>
              </Col>

            </Row>

            {/* ── QUICK ACTIONS ── */}
            <Card style={st.actionsCard} className="mb-4">
              <Card.Body style={{ padding: "14px 18px" }}>
                <div style={st.actionsRow}>
                  <span style={st.actionsLabel}>Quick Actions</span>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    <Button
                      variant="outline-primary"
                      size="sm"
                      style={st.actionBtn}
                      onClick={handleRefresh}
                      disabled={refreshing}
                      className="d-flex align-items-center gap-2"
                    >
                      <FiRefreshCw size={14} className={refreshing ? "spin" : ""} />
                      {refreshing ? "Refreshing..." : "Refresh Data"}
                    </Button>
                    {!isSystemAdmin() && (
                      <Button
                        variant="outline-primary"
                        size="sm"
                        style={st.actionBtn}
                        onClick={() => setShowUpdate(true)}
                        className="d-flex align-items-center gap-2"
                      >
                        <FiEdit2 size={14} /> Update Resources
                      </Button>
                    )}

                    <Button
                      variant="outline-secondary"
                      size="sm"
                      style={st.actionBtn}
                      onClick={handleExport}
                      className="d-flex align-items-center gap-2"
                    >
                      <FiDownload size={14} /> Export Report
                    </Button>
                  </div>
                </div>
              </Card.Body>
            </Card>

            {/* ── ALERTS SECTION ── */}
            {activeAlerts.length > 0 && (
              <Card style={st.alertsCard} className="mb-4">
                <Card.Header style={st.alertsHeader}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <FiBell size={15} />
                    <span>Active Alerts</span>
                    {criticalCount > 0 && <Badge bg="danger" style={st.alertCount}>{criticalCount} Critical</Badge>}
                    {warningCount  > 0 && <Badge bg="warning" text="dark" style={st.alertCount}>{warningCount} Warning</Badge>}
                  </div>
                  <Button
                    variant="outline-secondary"
                    size="sm"
                    style={{ ...st.actionBtn, marginLeft: "auto" }}
                    onClick={handleAcknowledgeAll}
                    className="d-flex align-items-center gap-1"
                  >
                    <FiCheck size={13} /> Acknowledge All
                  </Button>
                </Card.Header>
                <Card.Body style={{ padding: "12px 16px" }}>
                  <Row className="g-2">
                    {activeAlerts.map((alert) => (
                      <Col xs={12} md={6} key={alert.id}>
                        <div style={{
                          ...st.alertItem,
                          borderLeft: `3px solid ${alert.type === "critical" ? "#dc2626" : "#d97706"}`,
                          backgroundColor: alert.type === "critical" ? "#fff8f8" : "#fffbeb",
                        }}>
                          <div style={st.alertTop}>
                            <div>
                              <span style={{ ...st.alertType, color: alert.type === "critical" ? "#dc2626" : "#d97706" }}>
                                {alert.type === "critical" ? "🔴 CRITICAL" : "🟡 WARNING"}
                              </span>
                              <p style={st.alertHospital}>{alert.hospital}</p>
                            </div>
                            <Button
                              size="sm"
                              variant="outline-secondary"
                              style={st.ackBtn}
                              onClick={() => handleAcknowledge(alert.id)}
                              className="d-flex align-items-center gap-1"
                            >
                              <FiCheck size={11} /> Ack
                            </Button>
                          </div>
                          <p style={st.alertResource}>{alert.resource}</p>
                          <p style={st.alertMessage}>{alert.message}</p>
                          <p style={st.alertTime}><FiClock size={11} style={{ marginRight: 3 }} />{alert.time}</p>
                        </div>
                      </Col>
                    ))}
                  </Row>
                </Card.Body>
              </Card>
            )}

            {/* All acknowledged */}
            {activeAlerts.length === 0 && acknowledged.length > 0 && (
              <Card style={{ ...st.alertsCard, border: "1px solid #d1fae5" }} className="mb-4">
                <Card.Body style={{ padding: "16px 20px", display: "flex", alignItems: "center", gap: 10 }}>
                  <FiCheckCircle size={18} color="#16a34a" />
                  <span style={{ fontSize: "0.88rem", color: "#166534", fontWeight: 500 }}>
                    All alerts acknowledged. System is being monitored.
                  </span>
                </Card.Body>
              </Card>
            )}

            {/* ── HOSPITAL RESOURCE TABLE ── */}
            <Card style={st.tableCard}>
              <Card.Header style={st.tableHeader}>
                <FiHeart size={14} style={{ marginRight: 6 }} />
                Hospital Resource Status — {hospitals.length} facilities
              </Card.Header>
              <Card.Body style={{ padding: 0 }}>
                <div style={{ overflowX: "auto" }}>
                  <Table hover style={st.table}>
                    <thead style={st.thead}>
                      <tr>
                        <th style={{ minWidth: 200 }}>Hospital</th>
                        <th style={{ minWidth: 110 }}>Beds</th>
                        <th style={{ minWidth: 110 }}>ICU</th>
                        {BLOOD_GROUPS.map((g) => (
                          <th key={g} style={{ minWidth: 44, textAlign: "center" }}>{g}</th>
                        ))}
                        <th style={{ minWidth: 80 }}>Status</th>
                        <th style={{ minWidth: 100 }}>Updated</th>
                      </tr>
                    </thead>
                    <tbody>
                      {hospitals.map((h) => {
                        const worstPct = Math.min(pct(h.beds.available, h.beds.total), pct(h.icu.available, h.icu.total));
                        const rowStatus = worstPct > 50 ? "OK" : worstPct > 20 ? "Low" : "Critical";
                        return (
                          <tr key={h.id} style={st.trow}>
                            <td>
                              <p style={st.hName}>{h.name}</p>
                              <Badge bg="secondary" style={st.levelBadge}>{h.level}</Badge>
                              <span style={st.hCounty}>{h.county}</span>
                            </td>
                            <td><MiniBar available={h.beds.available} total={h.beds.total} /></td>
                            <td><MiniBar available={h.icu.available}  total={h.icu.total}  /></td>
                            {BLOOD_GROUPS.map((g) => (
                              <td key={g} style={{ textAlign: "center", verticalAlign: "middle" }}>
                                <span style={{ ...st.bloodCell, color: bloodColor(h.blood[g] ?? 0) }}>
                                  {h.blood[g] ?? 0}
                                </span>
                              </td>
                            ))}
                            <td>
                              <Badge
                                bg={rowStatus === "OK" ? "success" : rowStatus === "Low" ? "warning" : "danger"}
                                text={rowStatus === "Low" ? "dark" : undefined}
                                style={{ fontSize: "0.73rem", padding: "3px 10px" }}
                              >
                                {rowStatus}
                              </Badge>
                            </td>
                            <td style={st.updatedCell}>
                              {new Date(h.lastUpdated).toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" })}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </Table>
                </div>
              </Card.Body>
            </Card>

          </Container>
        </main>
      </div>

      {/* Update Resources Modal */}
      {showUpdate && (
        <UpdateModal
          hospitals={hospitals}
          onClose={() => setShowUpdate(false)}
          onSave={handleSaveUpdate}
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
  pageHeader:   { marginBottom: 24, paddingBottom: 16, borderBottom: "1px solid #e5e7eb" },
  pageTitle:    { fontSize: "1.4rem", fontWeight: 700, color: "#1f2937", marginBottom: 2 },
  pageSubtitle: { fontSize: "0.87rem", color: "#6b7280", margin: 0, display: "flex", alignItems: "center", flexWrap: "wrap", gap: 12 },
  refreshTime:  { display: "flex", alignItems: "center", fontSize: "0.78rem", color: "#9ca3af" },
  // Stat cards
  statCard:     { border: "1px solid #e5e7eb", borderRadius: 10, boxShadow: "0 1px 4px rgba(0,0,0,0.05)", backgroundColor: "#fff", height: "100%" },
  statBody:     { padding: "18px 20px" },
  statLabel:    { fontSize: "0.74rem", color: "#6b7280", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em", margin: 0 },
  statIcon:     { width: 36, height: 36, borderRadius: 9, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1rem", flexShrink: 0 },
  bigNum:       { fontSize: "1.9rem", fontWeight: 700, margin: "4px 0 8px", lineHeight: 1 },
  bigDen:       { fontSize: "1rem", fontWeight: 400, color: "#9ca3af" },
  statBar:      { height: 5, borderRadius: 10, marginBottom: 8 },
  statNote:     { fontSize: "0.77rem", color: "#6b7280", margin: 0 },
  // Actions
  actionsCard:  { border: "1px solid #e5e7eb", borderRadius: 10, boxShadow: "0 1px 4px rgba(0,0,0,0.05)", backgroundColor: "#fff" },
  actionsRow:   { display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" },
  actionsLabel: { fontSize: "0.82rem", fontWeight: 600, color: "#374151", whiteSpace: "nowrap" },
  actionBtn:    { fontSize: "0.82rem", borderRadius: 7, padding: "5px 12px", borderColor: "#e5e7eb" },
  // Alerts
  alertsCard:   { border: "1px solid #e5e7eb", borderRadius: 10, boxShadow: "0 1px 4px rgba(0,0,0,0.05)", backgroundColor: "#fff" },
  alertsHeader: { backgroundColor: "#f8fafc", borderBottom: "1px solid #e5e7eb", fontSize: "0.88rem", fontWeight: 600, color: "#374151", padding: "12px 16px", display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" },
  alertCount:   { fontSize: "0.7rem", padding: "2px 8px" },
  alertItem:    { padding: "12px 14px", borderRadius: 8, border: "1px solid #f3f4f6" },
  alertTop:     { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 },
  alertType:    { fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.05em" },
  alertHospital:{ fontSize: "0.85rem", fontWeight: 600, color: "#1f2937", margin: "2px 0 0" },
  alertResource:{ fontSize: "0.75rem", fontWeight: 600, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.04em", margin: "0 0 4px" },
  alertMessage: { fontSize: "0.83rem", color: "#374151", margin: 0, lineHeight: 1.5 },
  alertTime:    { fontSize: "0.72rem", color: "#9ca3af", margin: "6px 0 0", display: "flex", alignItems: "center" },
  ackBtn:       { fontSize: "0.75rem", borderRadius: 6, padding: "2px 8px", borderColor: "#e5e7eb", color: "#6b7280", flexShrink: 0 },
  // Table
  tableCard:    { border: "1px solid #e5e7eb", borderRadius: 10, boxShadow: "0 1px 4px rgba(0,0,0,0.05)", overflow: "hidden", backgroundColor: "#fff" },
  tableHeader:  { backgroundColor: "#f8fafc", borderBottom: "1px solid #e5e7eb", fontSize: "0.88rem", fontWeight: 600, color: "#374151", padding: "12px 16px", display: "flex", alignItems: "center" },
  table:        { marginBottom: 0, fontSize: "0.84rem" },
  thead:        { backgroundColor: "#f8fafc", fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.04em", color: "#6b7280" },
  trow:         { verticalAlign: "middle" },
  hName:        { fontSize: "0.85rem", fontWeight: 600, color: "#1f2937", margin: 0 },
  levelBadge:   { fontSize: "0.65rem", padding: "1px 6px", backgroundColor: "#e5e7eb", color: "#374151", marginRight: 6 },
  hCounty:      { fontSize: "0.72rem", color: "#9ca3af" },
  bloodCell:    { fontSize: "0.82rem", fontWeight: 700 },
  updatedCell:  { fontSize: "0.78rem", color: "#9ca3af" },
  // Modal
  modalHeader:  { borderBottom: "1px solid #e5e7eb", padding: "16px 24px" },
  modalTitle:   { fontSize: "1rem", fontWeight: 600, color: "#1f2937", display: "flex", alignItems: "center" },
  modalSection: { fontSize: "0.85rem", fontWeight: 600, color: "#374151", marginBottom: 12, paddingBottom: 8, borderBottom: "1px solid #f3f4f6", display: "flex", alignItems: "center" },
  modalFooter:  { borderTop: "1px solid #e5e7eb", padding: "12px 20px", display: "flex", justifyContent: "flex-end", gap: 8 },
  label:        { fontSize: "0.77rem", fontWeight: 600, color: "#374151", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 5 },
  input:        { fontSize: "0.9rem", borderColor: "#e5e7eb", borderRadius: 8, height: 40 },
  cancelBtn:    { fontSize: "0.85rem", borderRadius: 8, borderColor: "#e5e7eb", color: "#6b7280" },
  saveBtn:      { height: 40, fontSize: "0.9rem", fontWeight: 600, borderRadius: 8, backgroundColor: "#2563a8", border: "none", padding: "0 20px" },
};

export default ResourceMonitoring;
