/**
 * AmbulanceTracking.jsx — /ambulances
 * -------------------------------------
 * Dispatcher-only page for tracking ambulances in Nairobi + Kiambu region.
 *
 * Features:
 *  1. Ambulance status cards (Available, En Route, Emergency)
 *  2. Live map with ambulance positions (simulated drift)
 *  3. Dispatch modal — assign ambulance to a referral
 *  4. Update ambulance status
 *
 * API INTEGRATION:
 *  - GET    /api/ambulances/          → fetch all ambulances
 *  - PATCH  /api/ambulances/:id/      → update status/position
 *  - POST   /api/ambulances/dispatch/ → dispatch to referral
 */

import React, { useState, useEffect } from "react";
import {
  Container, Row, Col, Card, Button,
  Badge, Modal, Form, Spinner, Table
} from "react-bootstrap";
import {
  FiTruck, FiMapPin, FiAlertCircle,
  FiCheckCircle, FiRefreshCw, FiSend,
  FiClock, FiActivity
} from "react-icons/fi";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { toast } from "react-toastify";
import AppNavbar from "../components/common/Navbar";
import Sidebar   from "../components/common/Sidebar";
import { MOCK_REFERRALS } from "../data/mockData";

// Fix Leaflet icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl:       "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl:     "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

// Ambulance emoji marker
const makeAmbulanceIcon = (status) => {
  const color = status === "emergency" ? "#dc2626" : status === "en_route" ? "#d97706" : "#16a34a";
  const html = `
    <div style="position:relative;width:36px;height:36px;display:flex;align-items:center;justify-content:center;">
      ${status === "emergency" ? `<div style="position:absolute;width:36px;height:36px;border-radius:50%;background-color:#dc2626;opacity:0.25;animation:ambPulse 1.4s ease-out infinite;"></div>` : ""}
      <div style="width:32px;height:32px;border-radius:50%;background-color:#ffffff;border:2.5px solid ${color};display:flex;align-items:center;justify-content:center;font-size:16px;box-shadow:0 2px 6px rgba(0,0,0,0.18);position:relative;z-index:1;">🚑</div>
    </div>`;
  return L.divIcon({ html, className:"", iconSize:[36,36], iconAnchor:[18,18], popupAnchor:[0,-20] });
};

// ─────────────────────────────────────────
// MOCK AMBULANCES — Nairobi + Kiambu region
// ─────────────────────────────────────────
const INITIAL_AMBULANCES = [
  { id:"AMB-01", name:"Nairobi Central Unit 1", reg:"KBZ 001A", status:"available",  lat:-1.2850, lng:36.8200, driver:"John Mutua",    phone:"+254712000001" },
  { id:"AMB-02", name:"Westlands Unit 2",       reg:"KBZ 002B", status:"en_route",   lat:-1.2634, lng:36.7973, driver:"Peter Kamau",   phone:"+254712000002", referral:"REF-001" },
  { id:"AMB-03", name:"Thika Road Unit 3",      reg:"KBZ 003C", status:"emergency",  lat:-1.2200, lng:36.8800, driver:"Samuel Njoroge",phone:"+254712000003", referral:"REF-004" },
  { id:"AMB-04", name:"Karen Unit 4",           reg:"KBZ 004D", status:"available",  lat:-1.3190, lng:36.7150, driver:"Grace Wanjiku", phone:"+254712000004" },
  { id:"AMB-05", name:"Kiambu Unit 5",          reg:"KBZ 005E", status:"en_route",   lat:-1.1740, lng:36.8360, driver:"David Ochieng", phone:"+254712000005", referral:"REF-008" },
  { id:"AMB-06", name:"Thika Unit 6",           reg:"KBZ 006F", status:"available",  lat:-1.0340, lng:37.0700, driver:"Mary Akinyi",   phone:"+254712000006" },
  { id:"AMB-07", name:"Ruiru Unit 7",           reg:"KBZ 007G", status:"emergency",  lat:-1.1470, lng:36.9620, driver:"James Mwenda",  phone:"+254712000007", referral:"REF-010" },
];

const STATUS_META = {
  available: { label:"Available",  color:"#16a34a", bg:"#dcfce7", icon:<FiCheckCircle size={14}/> },
  en_route:  { label:"En Route",   color:"#d97706", bg:"#fef3e2", icon:<FiTruck size={14}/> },
  emergency: { label:"Emergency",  color:"#dc2626", bg:"#fef2f2", icon:<FiAlertCircle size={14}/> },
};

const pendingReferrals = MOCK_REFERRALS.filter((r) => r.status === "Pending");

// ─────────────────────────────────────────
// DISPATCH MODAL
// ─────────────────────────────────────────
const DispatchModal = ({ ambulance, onClose, onDispatch }) => {
  const [selectedRef, setSelectedRef] = useState("");
  const [loading,     setLoading]     = useState(false);

  const handleDispatch = async () => {
    if (!selectedRef) { toast.error("Please select a referral."); return; }
    setLoading(true);
    await new Promise((r) => setTimeout(r, 1200));
    onDispatch(ambulance.id, selectedRef);
    toast.success(`${ambulance.name} dispatched for referral ${selectedRef}!`);
    onClose();
    setLoading(false);
  };

  return (
    <Modal show onHide={onClose} centered>
      <Modal.Header closeButton style={s.modalHeader}>
        <Modal.Title style={s.modalTitle}>
          <FiSend size={15} style={{ marginRight:8 }}/> Dispatch {ambulance.name}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body style={{ padding:24 }}>
        <div style={s.ambInfoBox}>
          <p style={s.ambInfoLabel}>Ambulance</p>
          <p style={s.ambInfoValue}>🚑 {ambulance.name} · {ambulance.reg}</p>
          <p style={s.ambInfoSub}>Driver: {ambulance.driver} · {ambulance.phone}</p>
        </div>
        <Form.Group className="mt-3">
          <Form.Label style={s.label}>Assign to Referral <span style={{ color:"#dc2626" }}>*</span></Form.Label>
          <Form.Select style={s.input} value={selectedRef} onChange={(e) => setSelectedRef(e.target.value)}>
            <option value="">— Select pending referral —</option>
            {pendingReferrals.map((r) => (
              <option key={r.id} value={r.id}>
                {r.id} · {r.patientName} · Severity: {r.severity}%
              </option>
            ))}
          </Form.Select>
        </Form.Group>
      </Modal.Body>
      <Modal.Footer style={s.modalFooter}>
        <Button variant="outline-secondary" style={s.cancelBtn} onClick={onClose}>Cancel</Button>
        <Button style={s.dispatchBtn} onClick={handleDispatch} disabled={loading}
          className="d-flex align-items-center gap-2">
          {loading ? <><Spinner as="span" animation="border" size="sm"/>Dispatching...</> : <><FiSend size={14}/>Dispatch</>}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

// ─────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────
const AmbulanceTracking = () => {
  const [ambulances,    setAmbulances]    = useState(INITIAL_AMBULANCES);
  const [dispatchAmb,   setDispatchAmb]   = useState(null);
  const [refreshing,    setRefreshing]    = useState(false);

  // Drift en_route + emergency ambulances every 4s
  useEffect(() => {
    const interval = setInterval(() => {
      setAmbulances((prev) => prev.map((a) => {
        if (a.status === "available") return a;
        const drift = () => (Math.random() - 0.5) * 0.003;
        return { ...a, lat: a.lat + drift(), lng: a.lng + drift() };
      }));
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await new Promise((r) => setTimeout(r, 1000));
    setRefreshing(false);
    toast.success("Ambulance data refreshed.");
  };

  const handleDispatch = (ambId, refId) => {
    setAmbulances((prev) => prev.map((a) =>
      a.id === ambId ? { ...a, status:"en_route", referral:refId } : a
    ));
  };

  const handleStatusUpdate = (ambId, newStatus) => {
    setAmbulances((prev) => prev.map((a) =>
      a.id === ambId ? { ...a, status:newStatus, referral: newStatus === "available" ? undefined : a.referral } : a
    ));
    toast.success(`Status updated to ${STATUS_META[newStatus].label}`);
  };

  // Stats
  const available  = ambulances.filter((a) => a.status === "available").length;
  const enRoute    = ambulances.filter((a) => a.status === "en_route").length;
  const emergency  = ambulances.filter((a) => a.status === "emergency").length;

  return (
    <div style={s.appWrapper}>
      <style>{`@keyframes ambPulse { 0%{transform:scale(1);opacity:0.25} 70%{transform:scale(2.2);opacity:0} 100%{transform:scale(1);opacity:0} }`}</style>
      <AppNavbar/>
      <div style={s.bodyWrapper}>
        <Sidebar/>
        <main style={s.mainContent}>
          <Container fluid>

            {/* Header */}
            <div style={s.pageHeader}>
              <div>
                <h2 style={s.pageTitle}>Ambulance Tracking</h2>
                <p style={s.pageSubtitle}>Nairobi & Kiambu region — live ambulance positions and dispatch</p>
              </div>
              <Button variant="outline-secondary" style={s.refreshBtn}
                onClick={handleRefresh} disabled={refreshing}
                className="d-flex align-items-center gap-2">
                <FiRefreshCw size={14}/> {refreshing ? "Refreshing..." : "Refresh"}
              </Button>
            </div>

            {/* Stat cards */}
            <Row className="g-3 mb-4">
              {[
                { label:"Available",  value:available, color:"#16a34a", bg:"#dcfce7", icon:<FiCheckCircle size={18}/> },
                { label:"En Route",   value:enRoute,   color:"#d97706", bg:"#fef3e2", icon:<FiTruck size={18}/> },
                { label:"Emergency",  value:emergency, color:"#dc2626", bg:"#fef2f2", icon:<FiAlertCircle size={18}/> },
                { label:"Total Fleet",value:ambulances.length, color:"#2563a8", bg:"#eaf0fb", icon:<FiTruck size={18}/> },
              ].map((st,i) => (
                <Col xs={6} md={3} key={i}>
                  <Card style={{ ...s.statCard, borderTop:`3px solid ${st.color}` }}>
                    <Card.Body style={s.statBody}>
                      <div style={{ ...s.statIcon, color:st.color, backgroundColor:st.bg }}>{st.icon}</div>
                      <div>
                        <p style={s.statLabel}>{st.label}</p>
                        <p style={{ ...s.statValue, color:st.color }}>{st.value}</p>
                      </div>
                    </Card.Body>
                  </Card>
                </Col>
              ))}
            </Row>

            <Row className="g-4">
              {/* Map */}
              <Col xs={12} lg={7}>
                <Card style={s.card}>
                  <Card.Header style={s.cardHeader}>
                    <FiMapPin size={14} style={{marginRight:6}}/> Live Map — Nairobi & Kiambu
                  </Card.Header>
                  <Card.Body style={{ padding:0, overflow:"hidden", borderRadius:"0 0 10px 10px" }}>
                    <MapContainer center={[-1.2864, 36.8172]} zoom={11}
                      style={{ height:380, width:"100%" }} scrollWheelZoom={false}>
                      <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/>
                      {ambulances.map((a) => (
                        <Marker key={a.id} position={[a.lat, a.lng]} icon={makeAmbulanceIcon(a.status)}>
                          <Popup maxWidth={200}>
                            <div style={{ fontFamily:"Inter,sans-serif" }}>
                              <p style={{ fontWeight:700, margin:"0 0 4px", fontSize:"0.88rem" }}>🚑 {a.name}</p>
                              <p style={{ margin:"0 0 2px", fontSize:"0.78rem", color:"#6b7280" }}>{a.reg}</p>
                              <p style={{ margin:"0 0 2px", fontSize:"0.78rem" }}>Driver: {a.driver}</p>
                              <p style={{ margin:"0 0 6px", fontSize:"0.78rem" }}>
                                Status: <strong style={{ color:STATUS_META[a.status].color }}>{STATUS_META[a.status].label}</strong>
                              </p>
                              {a.referral && <p style={{ margin:0, fontSize:"0.75rem", color:"#2563a8" }}>Ref: {a.referral}</p>}
                            </div>
                          </Popup>
                        </Marker>
                      ))}
                    </MapContainer>
                  </Card.Body>
                </Card>
              </Col>

              {/* Ambulance list */}
              <Col xs={12} lg={5}>
                <Card style={s.card}>
                  <Card.Header style={s.cardHeader}>
                    <FiTruck size={14} style={{marginRight:6}}/> Fleet Status
                  </Card.Header>
                  <Card.Body style={{ padding:0 }}>
                    <div style={{ overflowY:"auto", maxHeight:380 }}>
                      {ambulances.map((a) => {
                        const meta = STATUS_META[a.status];
                        return (
                          <div key={a.id} style={s.ambRow}>
                            <div style={{ flex:1 }}>
                              <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:3 }}>
                                <span style={{ fontSize:"0.88rem", fontWeight:600, color:"#1f2937" }}>
                                  🚑 {a.name}
                                </span>
                                <span style={{ ...s.statusPill, color:meta.color, backgroundColor:meta.bg }}>
                                  {meta.icon} {meta.label}
                                </span>
                              </div>
                              <p style={s.ambSub}>{a.reg} · {a.driver}</p>
                              {a.referral && <p style={s.ambRef}>→ {a.referral}</p>}
                            </div>
                            <div style={{ display:"flex", flexDirection:"column", gap:4 }}>
                              {a.status === "available" && (
                                <Button size="sm" style={s.dispatchBtnSm}
                                  onClick={() => setDispatchAmb(a)}>
                                  <FiSend size={11}/> Dispatch
                                </Button>
                              )}
                              {a.status !== "available" && (
                                <Button size="sm" variant="outline-secondary" style={s.updateBtnSm}
                                  onClick={() => handleStatusUpdate(a.id, "available")}>
                                  ✓ Mark Free
                                </Button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </Card.Body>
                </Card>
              </Col>
            </Row>

          </Container>
        </main>
      </div>

      {dispatchAmb && (
        <DispatchModal
          ambulance={dispatchAmb}
          onClose={() => setDispatchAmb(null)}
          onDispatch={handleDispatch}
        />
      )}
    </div>
  );
};

const s = {
  appWrapper:   { display:"flex", flexDirection:"column", minHeight:"100vh", backgroundColor:"#f0f4f8" },
  bodyWrapper:  { display:"flex", flex:1 },
  mainContent:  { flex:1, padding:"28px 24px", marginLeft:"240px", backgroundColor:"#f0f4f8" },
  pageHeader:   { display:"flex", alignItems:"flex-start", justifyContent:"space-between", flexWrap:"wrap", gap:12, marginBottom:24, paddingBottom:16, borderBottom:"1px solid #e5e7eb" },
  pageTitle:    { fontSize:"1.4rem", fontWeight:700, color:"#1f2937", marginBottom:2 },
  pageSubtitle: { fontSize:"0.87rem", color:"#6b7280", margin:0 },
  refreshBtn:   { fontSize:"0.85rem", borderRadius:8, borderColor:"#e5e7eb", color:"#6b7280", height:38, padding:"0 14px" },
  statCard:     { border:"1px solid #e5e7eb", borderRadius:10, boxShadow:"0 1px 4px rgba(0,0,0,0.06)", backgroundColor:"#fff" },
  statBody:     { display:"flex", alignItems:"center", gap:14, padding:"16px 18px" },
  statIcon:     { width:42, height:42, borderRadius:10, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 },
  statLabel:    { fontSize:"0.74rem", color:"#6b7280", fontWeight:600, textTransform:"uppercase", letterSpacing:"0.04em", margin:0 },
  statValue:    { fontSize:"1.4rem", fontWeight:700, margin:0, marginTop:1 },
  card:         { border:"1px solid #e5e7eb", borderRadius:10, boxShadow:"0 1px 4px rgba(0,0,0,0.06)", backgroundColor:"#fff" },
  cardHeader:   { backgroundColor:"#f8fafc", borderBottom:"1px solid #e5e7eb", fontSize:"0.88rem", fontWeight:600, color:"#374151", padding:"11px 16px", display:"flex", alignItems:"center" },
  ambRow:       { display:"flex", alignItems:"center", justifyContent:"space-between", padding:"12px 16px", borderBottom:"1px solid #f3f4f6", gap:10 },
  ambSub:       { fontSize:"0.75rem", color:"#9ca3af", margin:0 },
  ambRef:       { fontSize:"0.75rem", color:"#2563a8", fontWeight:600, margin:"2px 0 0", fontFamily:"monospace" },
  statusPill:   { fontSize:"0.7rem", fontWeight:600, padding:"2px 8px", borderRadius:20, display:"flex", alignItems:"center", gap:4 },
  dispatchBtnSm:{ fontSize:"0.75rem", borderRadius:6, backgroundColor:"#2563a8", border:"none", color:"#fff", padding:"3px 10px", display:"flex", alignItems:"center", gap:4 },
  updateBtnSm:  { fontSize:"0.75rem", borderRadius:6, borderColor:"#e5e7eb", color:"#16a34a", padding:"3px 10px" },
  modalHeader:  { borderBottom:"1px solid #e5e7eb", padding:"16px 24px" },
  modalTitle:   { fontSize:"1rem", fontWeight:600, color:"#1f2937", display:"flex", alignItems:"center" },
  modalFooter:  { borderTop:"1px solid #e5e7eb", padding:"12px 20px", display:"flex", justifyContent:"flex-end", gap:8 },
  label:        { fontSize:"0.78rem", fontWeight:600, color:"#374151", textTransform:"uppercase", letterSpacing:"0.04em", marginBottom:6, display:"block" },
  input:        { fontSize:"0.9rem", borderColor:"#e5e7eb", borderRadius:8, height:42 },
  cancelBtn:    { fontSize:"0.85rem", borderRadius:8, borderColor:"#e5e7eb", color:"#6b7280" },
  dispatchBtn:  { height:40, fontSize:"0.9rem", fontWeight:600, borderRadius:8, backgroundColor:"#2563a8", border:"none", padding:"0 20px" },
  ambInfoBox:   { backgroundColor:"#f8fafc", borderRadius:8, padding:"12px 14px", border:"1px solid #e5e7eb" },
  ambInfoLabel: { fontSize:"0.72rem", fontWeight:600, color:"#9ca3af", textTransform:"uppercase", letterSpacing:"0.05em", margin:0 },
  ambInfoValue: { fontSize:"0.92rem", fontWeight:700, color:"#1f2937", margin:"4px 0 2px" },
  ambInfoSub:   { fontSize:"0.78rem", color:"#6b7280", margin:0 },
};

export default AmbulanceTracking;
