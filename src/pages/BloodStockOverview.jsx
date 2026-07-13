/**
 * BloodStockOverview.jsx — /blood-stock
 * ----------------------------------------
 * System Admin only — national blood stock overview.
 * Shows blood inventory across ALL hospitals in the network.
 *
 * Features:
 *  1. Summary stats (total units, critical groups, hospitals with shortage)
 *  2. Blood group breakdown across all hospitals (bar-style indicators)
 *  3. Per-hospital blood inventory table
 *  4. Critical shortage alerts
 *
 * API INTEGRATION:
 *  - GET /api/hospitals/blood-summary/ → replace HOSPITALS import
 */

import React, { useState, useMemo } from "react";
import {
  Container, Row, Col, Card, Table,
  Badge, InputGroup, Form, Button, ProgressBar
} from "react-bootstrap";
import {
  FiDroplet, FiAlertCircle, FiSearch,
  FiCheckCircle, FiRefreshCw
} from "react-icons/fi";
import { toast } from "react-toastify";
import AppNavbar from "../components/common/Navbar";
import Sidebar   from "../components/common/Sidebar";
import { HOSPITALS } from "../data/mockData";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const LOW_THRESHOLD     = 5;   // units — show red
const WARNING_THRESHOLD = 15;  // units — show yellow

// ─────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────
const groupColor = (units) => {
  if (units === 0)              return "#dc2626";
  if (units < LOW_THRESHOLD)    return "#dc2626";
  if (units < WARNING_THRESHOLD)return "#d97706";
  return "#16a34a";
};

const groupVariant = (units) => {
  if (units < LOW_THRESHOLD)    return "danger";
  if (units < WARNING_THRESHOLD)return "warning";
  return "success";
};

const UnitChip = ({ group, units }) => {
  const color = groupColor(units);
  const bg    = units === 0 ? "#fef2f2" : units < LOW_THRESHOLD ? "#fef2f2" : units < WARNING_THRESHOLD ? "#fef3e2" : "#f0fdf4";
  return (
    <div style={{ textAlign: "center", minWidth: 48 }}>
      <div style={{ fontSize: "0.68rem", fontWeight: 700, color: "#6b7280", marginBottom: 2 }}>{group}</div>
      <div style={{ backgroundColor: bg, color, border: `1px solid ${color}44`, borderRadius: 6, padding: "3px 6px", fontSize: "0.82rem", fontWeight: 700 }}>
        {units}
      </div>
    </div>
  );
};

// ─────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────
const BloodStockOverview = () => {
  const [search,     setSearch]     = useState("");
  const [filterGroup,setFilterGroup]= useState("");
  const [refreshing, setRefreshing] = useState(false);

  // Aggregate blood totals across all hospitals
  const systemTotals = useMemo(() => {
    const totals = {};
    BLOOD_GROUPS.forEach((g) => {
      totals[g] = HOSPITALS.reduce((sum, h) => sum + (h.blood[g] || 0), 0);
    });
    return totals;
  }, []);

  // Hospitals with at least one critically low blood group
  const criticalHospitals = useMemo(() =>
    HOSPITALS.filter((h) =>
      BLOOD_GROUPS.some((g) => (h.blood[g] || 0) < LOW_THRESHOLD)
    ), []);

  // Total units across system
  const totalUnits = Object.values(systemTotals).reduce((a, b) => a + b, 0);

  // Critical groups (system-wide zero or very low)
  const criticalGroups = BLOOD_GROUPS.filter((g) => systemTotals[g] < LOW_THRESHOLD * HOSPITALS.length * 0.3);

  // Filtered hospitals for table
  const filtered = useMemo(() => HOSPITALS.filter((h) => {
    const matchSearch = h.name.toLowerCase().includes(search.toLowerCase()) ||
                        h.county.toLowerCase().includes(search.toLowerCase());
    const matchGroup  = !filterGroup || (h.blood[filterGroup] || 0) < LOW_THRESHOLD;
    return matchSearch && matchGroup;
  }), [search, filterGroup]);

  const handleRefresh = async () => {
    setRefreshing(true);
    // API INTEGRATION: const data = await api.get("/hospitals/blood-summary/");
    await new Promise((r) => setTimeout(r, 1000));
    setRefreshing(false);
    toast.success("Blood stock data refreshed.");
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
                <h2 style={st.pageTitle}>Blood Stock Overview</h2>
                <p style={st.pageSubtitle}>
                  National blood inventory across all {HOSPITALS.length} facilities
                </p>
              </div>
              <Button variant="outline-secondary" style={st.refreshBtn}
                onClick={handleRefresh} disabled={refreshing}
                className="d-flex align-items-center gap-2">
                <FiRefreshCw size={14} className={refreshing ? "spin" : ""}/>
                {refreshing ? "Refreshing..." : "Refresh"}
              </Button>
            </div>

            {/* Summary stat cards */}
            <Row className="g-3 mb-4">
              <Col xs={6} md={3}>
                <Card style={{ ...st.statCard, borderTop: "3px solid #dc2626" }}>
                  <Card.Body style={st.statBody}>
                    <div style={{ ...st.statIcon, color: "#dc2626", backgroundColor: "#fef2f2" }}>
                      <FiDroplet size={18}/>
                    </div>
                    <div>
                      <p style={st.statLabel}>Total Blood Units</p>
                      <p style={{ ...st.statValue, color: "#dc2626" }}>{totalUnits}</p>
                      <p style={st.statNote}>across all facilities</p>
                    </div>
                  </Card.Body>
                </Card>
              </Col>
              <Col xs={6} md={3}>
                <Card style={{ ...st.statCard, borderTop: "3px solid #d97706" }}>
                  <Card.Body style={st.statBody}>
                    <div style={{ ...st.statIcon, color: "#d97706", backgroundColor: "#fef3e2" }}>
                      <FiAlertCircle size={18}/>
                    </div>
                    <div>
                      <p style={st.statLabel}>Critical Hospitals</p>
                      <p style={{ ...st.statValue, color: "#d97706" }}>{criticalHospitals.length}</p>
                      <p style={st.statNote}>with low stock groups</p>
                    </div>
                  </Card.Body>
                </Card>
              </Col>
              <Col xs={6} md={3}>
                <Card style={{ ...st.statCard, borderTop: "3px solid #2563a8" }}>
                  <Card.Body style={st.statBody}>
                    <div style={{ ...st.statIcon, color: "#2563a8", backgroundColor: "#eaf0fb" }}>
                      <FiDroplet size={18}/>
                    </div>
                    <div>
                      <p style={st.statLabel}>Blood Groups Tracked</p>
                      <p style={{ ...st.statValue, color: "#2563a8" }}>{BLOOD_GROUPS.length}</p>
                      <p style={st.statNote}>A, B, AB, O variants</p>
                    </div>
                  </Card.Body>
                </Card>
              </Col>
              <Col xs={6} md={3}>
                <Card style={{ ...st.statCard, borderTop: "3px solid #16a34a" }}>
                  <Card.Body style={st.statBody}>
                    <div style={{ ...st.statIcon, color: "#16a34a", backgroundColor: "#dcfce7" }}>
                      <FiCheckCircle size={18}/>
                    </div>
                    <div>
                      <p style={st.statLabel}>Well Stocked</p>
                      <p style={{ ...st.statValue, color: "#16a34a" }}>
                        {HOSPITALS.length - criticalHospitals.length}
                      </p>
                      <p style={st.statNote}>facilities adequate</p>
                    </div>
                  </Card.Body>
                </Card>
              </Col>
            </Row>

            {/* System-wide blood group totals */}
            <Card style={st.card} className="mb-4">
              <Card.Header style={st.cardHeader}>
                <FiDroplet size={14} style={{ marginRight: 6 }}/>
                System-Wide Blood Group Totals
              </Card.Header>
              <Card.Body style={{ padding: "20px 24px" }}>
                <Row className="g-3">
                  {BLOOD_GROUPS.map((g) => {
                    const units   = systemTotals[g];
                    const max     = Math.max(...BLOOD_GROUPS.map((x) => systemTotals[x]));
                    const pct     = max > 0 ? Math.round((units / max) * 100) : 0;
                    const color   = groupColor(units);
                    const variant = groupVariant(units);
                    return (
                      <Col xs={6} md={3} key={g}>
                        <div style={st.groupCard}>
                          <div style={st.groupHeader}>
                            <span style={st.groupName}>{g}</span>
                            <span style={{ ...st.groupUnits, color }}>{units} units</span>
                          </div>
                          <ProgressBar now={pct} variant={variant} style={{ height: 8, borderRadius: 10 }}/>
                          {units < LOW_THRESHOLD * HOSPITALS.length * 0.3 && (
                            <p style={st.groupAlert}>
                              <FiAlertCircle size={11} style={{ marginRight: 3 }}/>
                              System-wide shortage
                            </p>
                          )}
                        </div>
                      </Col>
                    );
                  })}
                </Row>
              </Card.Body>
            </Card>

            {/* Critical shortage alerts */}
            {criticalHospitals.length > 0 && (
              <Card style={{ ...st.card, borderLeft: "4px solid #dc2626" }} className="mb-4">
                <Card.Header style={{ ...st.cardHeader, backgroundColor: "#fef2f2" }}>
                  <FiAlertCircle size={14} style={{ marginRight: 6, color: "#dc2626" }}/>
                  <span style={{ color: "#dc2626" }}>
                    Critical Shortage Alerts — {criticalHospitals.length} {criticalHospitals.length === 1 ? "facility" : "facilities"}
                  </span>
                </Card.Header>
                <Card.Body style={{ padding: "14px 20px" }}>
                  {criticalHospitals.map((h) => {
                    const lowGroups = BLOOD_GROUPS.filter((g) => (h.blood[g] || 0) < LOW_THRESHOLD);
                    return (
                      <div key={h.id} style={st.alertRow}>
                        <div>
                          <p style={st.alertHospital}>{h.name}</p>
                          <p style={st.alertCounty}>{h.county} · {h.level}</p>
                        </div>
                        <div style={st.alertGroups}>
                          {lowGroups.map((g) => (
                            <span key={g} style={st.alertBadge}>
                              {g}: {h.blood[g] || 0}
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </Card.Body>
              </Card>
            )}

            {/* Per-hospital table */}
            <Card style={st.card}>
              <Card.Header style={{ ...st.cardHeader, justifyContent: "space-between" }}>
                <span><FiDroplet size={14} style={{ marginRight: 6 }}/>Per-Hospital Blood Inventory</span>
                <span style={{ fontSize: "0.8rem", color: "#9ca3af" }}>
                  Showing {filtered.length} of {HOSPITALS.length} hospitals
                </span>
              </Card.Header>

              {/* Table filters */}
              <div style={{ padding: "12px 16px", borderBottom: "1px solid #e5e7eb" }}>
                <Row className="g-2">
                  <Col xs={12} md={6}>
                    <InputGroup>
                      <InputGroup.Text style={st.searchAddon}><FiSearch size={14}/></InputGroup.Text>
                      <Form.Control placeholder="Search hospital or county..."
                        value={search} onChange={(e) => setSearch(e.target.value)}
                        style={{ fontSize: "0.87rem", borderColor: "#e5e7eb", height: 36 }}/>
                    </InputGroup>
                  </Col>
                  <Col xs={6} md={3}>
                    <Form.Select style={st.filterSelect} value={filterGroup}
                      onChange={(e) => setFilterGroup(e.target.value)}>
                      <option value="">All Groups</option>
                      <option value="filter">Show Critical Only</option>
                      {BLOOD_GROUPS.map((g) => <option key={g} value={g}>Low {g}</option>)}
                    </Form.Select>
                  </Col>
                  <Col xs={6} md={3} className="text-end">
                    <Button variant="outline-secondary" size="sm" style={st.clearBtn}
                      onClick={() => { setSearch(""); setFilterGroup(""); }}>
                      Clear
                    </Button>
                  </Col>
                </Row>
              </div>

              <Card.Body style={{ padding: 0 }}>
                <div style={{ overflowX: "auto" }}>
                  <Table hover style={{ marginBottom: 0, fontSize: "0.83rem" }}>
                    <thead style={st.thead}>
                      <tr>
                        <th>Hospital</th>
                        <th>Level</th>
                        <th>County</th>
                        {BLOOD_GROUPS.map((g) => <th key={g} style={{ textAlign: "center", minWidth: 46 }}>{g}</th>)}
                        <th style={{ textAlign: "center" }}>Total</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((h) => {
                        const total    = Object.values(h.blood).reduce((a, b) => a + b, 0);
                        const hasLow   = BLOOD_GROUPS.some((g) => (h.blood[g] || 0) < LOW_THRESHOLD);
                        const hasWarn  = BLOOD_GROUPS.some((g) => (h.blood[g] || 0) < WARNING_THRESHOLD);
                        return (
                          <tr key={h.id} style={{ verticalAlign: "middle" }}>
                            <td style={{ fontWeight: 600, color: "#1f2937", fontSize: "0.85rem" }}>{h.name}</td>
                            <td><Badge bg="secondary" style={{ fontSize: "0.68rem" }}>{h.level}</Badge></td>
                            <td style={{ color: "#6b7280" }}>{h.county}</td>
                            {BLOOD_GROUPS.map((g) => {
                              const units = h.blood[g] || 0;
                              const c     = groupColor(units);
                              return (
                                <td key={g} style={{ textAlign: "center" }}>
                                  <span style={{ color: c, fontWeight: 700, fontSize: "0.82rem" }}>{units}</span>
                                </td>
                              );
                            })}
                            <td style={{ textAlign: "center", fontWeight: 700, color: "#1f2937" }}>{total}</td>
                            <td>
                              {hasLow
                                ? <Badge bg="danger"   style={{ fontSize: "0.68rem" }}>Critical</Badge>
                                : hasWarn
                                ? <Badge bg="warning"  style={{ fontSize: "0.68rem" }}>Low</Badge>
                                : <Badge bg="success"  style={{ fontSize: "0.68rem" }}>OK</Badge>
                              }
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    {/* Footer totals row */}
                    <tfoot style={{ backgroundColor: "#f8fafc", borderTop: "2px solid #e5e7eb" }}>
                      <tr>
                        <td colSpan={3} style={{ fontWeight: 700, color: "#374151", padding: "10px 12px" }}>
                          System Total
                        </td>
                        {BLOOD_GROUPS.map((g) => (
                          <td key={g} style={{ textAlign: "center", fontWeight: 700, color: groupColor(systemTotals[g]), padding: "10px 4px" }}>
                            {systemTotals[g]}
                          </td>
                        ))}
                        <td style={{ textAlign: "center", fontWeight: 700, color: "#1f2937" }}>{totalUnits}</td>
                        <td/>
                      </tr>
                    </tfoot>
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
  appWrapper:   { display: "flex", flexDirection: "column", minHeight: "100vh", backgroundColor: "#f0f4f8" },
  bodyWrapper:  { display: "flex", flex: 1 },
  mainContent:  { flex: 1, padding: "28px 24px", marginLeft: "240px", backgroundColor: "#f0f4f8" },
  pageHeader:   { display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 24, paddingBottom: 16, borderBottom: "1px solid #e5e7eb" },
  pageTitle:    { fontSize: "1.4rem", fontWeight: 700, color: "#1f2937", marginBottom: 2 },
  pageSubtitle: { fontSize: "0.87rem", color: "#6b7280", margin: 0 },
  refreshBtn:   { fontSize: "0.85rem", borderRadius: 8, borderColor: "#e5e7eb", color: "#6b7280", height: 38, padding: "0 14px" },
  statCard:     { border: "1px solid #e5e7eb", borderRadius: 10, boxShadow: "0 1px 4px rgba(0,0,0,0.06)", backgroundColor: "#fff" },
  statBody:     { display: "flex", alignItems: "center", gap: 14, padding: "16px 18px" },
  statIcon:     { width: 42, height: 42, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  statLabel:    { fontSize: "0.74rem", color: "#6b7280", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em", margin: 0 },
  statValue:    { fontSize: "1.4rem", fontWeight: 700, margin: "2px 0 0" },
  statNote:     { fontSize: "0.72rem", color: "#9ca3af", margin: 0 },
  card:         { border: "1px solid #e5e7eb", borderRadius: 10, boxShadow: "0 1px 4px rgba(0,0,0,0.06)", backgroundColor: "#fff" },
  cardHeader:   { backgroundColor: "#f8fafc", borderBottom: "1px solid #e5e7eb", fontSize: "0.88rem", fontWeight: 600, color: "#374151", padding: "11px 18px", display: "flex", alignItems: "center" },
  groupCard:    { backgroundColor: "#f8fafc", borderRadius: 8, padding: "12px 14px", border: "1px solid #e5e7eb" },
  groupHeader:  { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  groupName:    { fontSize: "0.92rem", fontWeight: 700, color: "#1f2937" },
  groupUnits:   { fontSize: "0.82rem", fontWeight: 700 },
  groupAlert:   { fontSize: "0.72rem", color: "#dc2626", margin: "6px 0 0", display: "flex", alignItems: "center" },
  alertRow:     { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: "1px solid #fecaca", flexWrap: "wrap", gap: 8 },
  alertHospital:{ fontSize: "0.88rem", fontWeight: 600, color: "#1f2937", margin: 0 },
  alertCounty:  { fontSize: "0.75rem", color: "#9ca3af", margin: 0 },
  alertGroups:  { display: "flex", gap: 6, flexWrap: "wrap" },
  alertBadge:   { fontSize: "0.72rem", fontWeight: 700, backgroundColor: "#fef2f2", color: "#dc2626", padding: "2px 8px", borderRadius: 20, border: "1px solid #fecaca" },
  searchAddon:  { backgroundColor: "#f8fafc", borderColor: "#e5e7eb", color: "#9ca3af" },
  filterSelect: { fontSize: "0.87rem", borderColor: "#e5e7eb", height: 36, borderRadius: 7 },
  clearBtn:     { fontSize: "0.78rem", borderRadius: 7, borderColor: "#e5e7eb", color: "#6b7280" },
  thead:        { backgroundColor: "#f8fafc", fontSize: "0.73rem", textTransform: "uppercase", letterSpacing: "0.04em", color: "#6b7280" },
};

export default BloodStockOverview;
