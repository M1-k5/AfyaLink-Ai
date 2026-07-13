/**
 * ReferralDetail.jsx — /referrals/:id
 * --------------------------------------
 * Updated per DeepSeek brief — Hybrid Accept/Reject model:
 *
 *  AUTO-ACCEPT: System auto-accepts if destination hospital has capacity
 *  MANUAL OVERRIDE: Hospital Admin can reject if:
 *    - Resources changed before patient arrives
 *    - Patient didn't arrive within timeframe
 *    - Other operational reasons
 *  LOG: All decisions (auto-accept, manual accept, manual reject) stored in timeline
 */

import React, { useState, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Container, Row, Col, Card, Button,
  Badge, Modal, Form, Spinner
} from "react-bootstrap";
import {
  FiArrowLeft, FiX, FiCheckCircle,
  FiMapPin, FiClock, FiUser, FiActivity,
  FiAlertCircle, FiTruck, FiShield, FiInfo
} from "react-icons/fi";
import { MapContainer, TileLayer, Marker, Popup, Polyline } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { toast } from "react-toastify";
import AppNavbar  from "../../components/common/Navbar";
import Sidebar    from "../../components/common/Sidebar";
import { StatusBadge, SeverityBar, PriorityBadge, formatDate, timeAgo } from "../../components/referrals/ReferralUtils";
import { MOCK_REFERRALS, HOSPITALS } from "../../data/mockData";
import { useAuth } from "../../context/AuthContext";
import { useReferrals } from "../../context/ReferralContext";

// Fix Leaflet icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl:       "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl:     "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const makeIcon = (color) => new L.Icon({
  iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${color}.png`,
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize:[25,41], iconAnchor:[12,41], popupAnchor:[1,-34], shadowSize:[41,41],
});

// ETA calculation
const calcETA = (src, dst) => {
  if (!src || !dst) return null;
  const R    = 6371;
  const dLat = ((dst.lat - src.lat) * Math.PI) / 180;
  const dLng = ((dst.lng - src.lng) * Math.PI) / 180;
  const a    = Math.sin(dLat/2)**2 + Math.cos((src.lat*Math.PI)/180) * Math.cos((dst.lat*Math.PI)/180) * Math.sin(dLng/2)**2;
  const dist = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return { distKm: dist.toFixed(1), mins: Math.round((dist/40)*60) };
};

// ─────────────────────────────────────────
// INFO ROW
// ─────────────────────────────────────────
const InfoRow = ({ icon, label, value }) => (
  <div style={s.infoRow}>
    <div style={s.infoIcon}>{icon}</div>
    <div>
      <p style={s.infoLabel}>{label}</p>
      <p style={s.infoValue}>{value || "—"}</p>
    </div>
  </div>
);

// ─────────────────────────────────────────
// TIMELINE ITEM
// ─────────────────────────────────────────
const TimelineItem = ({ status, time, note, by, isLast }) => {
  const color =
    status === "Completed"     ? "#16a34a" :
    status === "Rejected"      ? "#dc2626" :
    status === "Accepted"      ? "#0e9f8e" :
    status === "Auto-Accepted" ? "#2563a8" :
    status === "Active"        ? "#2563a8" : "#d97706";

  const byColor =
    by === "System"       ? "#6b7280" :
    by === "Doctor"       ? "#7c3aed" :
    by === "Hospital Admin"?"#0e9f8e" : "#6b7280";

  return (
    <div style={{ display:"flex", gap:14, position:"relative" }}>
      <div style={{ display:"flex", flexDirection:"column", alignItems:"center", flexShrink:0 }}>
        <div style={{ width:12, height:12, borderRadius:"50%", backgroundColor:color, marginTop:4, flexShrink:0, zIndex:1 }}/>
        {!isLast && <div style={{ width:2, flex:1, backgroundColor:"#e5e7eb", margin:"4px 0" }}/>}
      </div>
      <div style={{ paddingBottom: isLast ? 0 : 20 }}>
        <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
          <p style={{ ...s.timelineStatus, color }}>{status}</p>
          {by && (
            <span style={{ fontSize:"0.7rem", fontWeight:600, color:byColor, backgroundColor:`${byColor}11`, padding:"1px 7px", borderRadius:20, border:`1px solid ${byColor}33` }}>
              {by === "System" ? "🤖 Auto" : by}
            </span>
          )}
        </div>
        <p style={s.timelineNote}>{note}</p>
        <p style={s.timelineTime}>{formatDate(time)}</p>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────
// AUTO-ACCEPT STATUS BANNER
// ─────────────────────────────────────────
const AutoAcceptBanner = ({ referral }) => {
  if (!referral.autoAccepted) return (
    <div style={{ ...s.banner, backgroundColor:"#fef9c3", border:"1px solid #fde68a" }}>
      <FiInfo size={16} style={{ color:"#d97706", marginRight:10, flexShrink:0 }}/>
      <div>
        <p style={{ ...s.bannerTitle, color:"#92400e" }}>Awaiting Manual Review</p>
        <p style={s.bannerText}>
          System could not auto-accept — destination hospital capacity was below threshold.
          Hospital Admin must manually review and accept or reject.
        </p>
      </div>
    </div>
  );

  return (
    <div style={{ ...s.banner, backgroundColor:"#f0fdf4", border:"1px solid #bbf7d0" }}>
      <FiCheckCircle size={16} style={{ color:"#16a34a", marginRight:10, flexShrink:0 }}/>
      <div>
        <p style={{ ...s.bannerTitle, color:"#166534" }}>Auto-Accepted by System</p>
        <p style={s.bannerText}>
          Destination hospital had sufficient capacity. Accepted automatically at referral creation.
          Hospital Admin can still override if operational conditions change.
        </p>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────
const ReferralDetail = () => {
  const { id }     = useParams();
  const navigate   = useNavigate();
  const { user, canManageReferral, isSystemAdmin } = useAuth();

  const { referrals, updateReferral: updateInContext } = useReferrals();
  const [referral, setReferral] = useState(() =>
    referrals.find((r) => r.id === id) || null
  );
  const [showRejectModal,  setShowRejectModal]  = useState(false);
  const [showAcceptModal,  setShowAcceptModal]  = useState(false);
  const [rejectReason,     setRejectReason]     = useState("");
  const [loading,          setLoading]          = useState(false);

  const srcHospital = HOSPITALS.find((h) => h.id === referral?.sourceHospitalId);
  const dstHospital = HOSPITALS.find((h) => h.id === referral?.destHospitalId);
  const eta         = useMemo(() => calcETA(srcHospital, dstHospital), [srcHospital, dstHospital]);

  const mapCenter = srcHospital && dstHospital
    ? [(srcHospital.lat + dstHospital.lat)/2, (srcHospital.lng + dstHospital.lng)/2]
    : [-1.2921, 36.8219];

  const routeLine = srcHospital && dstHospital
    ? [[srcHospital.lat, srcHospital.lng],[dstHospital.lat, dstHospital.lng]]
    : [];

  // Action handlers
  const handleAction = async (newStatus, note, by, extra = {}) => {
    setLoading(true);
    await new Promise((r) => setTimeout(r, 800));
    const updated = {
      ...referral,
      status: newStatus,
      ...extra,
      timeline: [
        ...referral.timeline,
        { status:newStatus, time:new Date().toISOString(), note, by },
      ],
    };
    setReferral(updated);
    updateInContext(updated); // sync with referral list
    setLoading(false);
  };

  const handleManualAccept = async () => {
    await handleAction(
      "Active",
      `Manually accepted by ${user?.name} — Hospital Admin override.`,
      "Hospital Admin",
      { acceptedBy: user?.name, autoAccepted: false }
    );
    toast.success("Referral manually accepted. Patient transfer confirmed.");
    setShowAcceptModal(false);
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) { toast.error("Please provide a rejection reason."); return; }
    await handleAction(
      "Rejected",
      rejectReason,
      "Hospital Admin",
      { overrideReason: rejectReason }
    );
    toast.success("Referral rejected. Source hospital has been notified.");
    setShowRejectModal(false);
    setRejectReason("");
  };

  const handleComplete = async () => {
    await handleAction(
      "Completed",
      "Patient successfully transferred and care handed over.",
      "Hospital Admin"
    );
    toast.success("Referral marked as completed.");
  };

  // Who can do what
  const isManageable  = canManageReferral(referral);
  const canAccept     = isManageable && referral?.status === "Pending";
  const canReject     = isManageable && ["Pending","Active","Auto-Accepted"].includes(referral?.status);
  const canComplete   = isManageable && ["Active"].includes(referral?.status);

  if (!referral) return (
    <div style={s.appWrapper}>
      <AppNavbar/><div style={s.bodyWrapper}><Sidebar/>
      <main style={s.mainContent}>
        <Container fluid>
          <div style={s.notFound}>
            <FiAlertCircle size={48} color="#d97706"/>
            <h4 style={{ marginTop:16, color:"#1f2937" }}>Referral Not Found</h4>
            <p style={{ color:"#6b7280" }}>Referral <strong>{id}</strong> does not exist.</p>
            <Button style={s.primaryBtn} onClick={() => navigate("/referrals")}>Back to Referrals</Button>
          </div>
        </Container>
      </main></div>
    </div>
  );

  return (
    <div style={s.appWrapper}>
      <AppNavbar/>
      <div style={s.bodyWrapper}>
        <Sidebar/>
        <main style={s.mainContent}>
          <Container fluid>

            {/* Header */}
            <div style={s.pageHeader}>
              <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                <Button variant="outline-secondary" size="sm" style={s.backBtn}
                  onClick={() => navigate("/referrals")}
                  className="d-flex align-items-center gap-1">
                  <FiArrowLeft size={14}/> Back
                </Button>
                <div>
                  <h2 style={s.pageTitle}>
                    Referral {referral.id}
                    <span style={{ marginLeft:10 }}>
                      <Badge bg={referral.status==="Active"?"primary":referral.status==="Pending"?"warning":referral.status==="Completed"?"success":"danger"} style={{ fontSize:"0.78rem" }}>
                        {referral.status}
                      </Badge>
                    </span>
                    {referral.autoAccepted && (
                      <span style={{ ...s.autoBadge, marginLeft:8 }}>
                        🤖 Auto-Accepted
                      </span>
                    )}
                  </h2>
                  <p style={s.pageSubtitle}>Created {timeAgo(referral.createdAt)} · {formatDate(referral.createdAt)}</p>
                </div>
              </div>

              {/* Action buttons — hospital_admin of destination only */}
              {!isSystemAdmin() && (
                <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
                  {canAccept && (
                    <Button style={s.acceptBtn} onClick={() => setShowAcceptModal(true)}
                      className="d-flex align-items-center gap-2" disabled={loading}>
                      <FiCheckCircle size={14}/> Manual Accept
                    </Button>
                  )}
                  {canComplete && (
                    <Button style={s.completeBtn} onClick={handleComplete}
                      className="d-flex align-items-center gap-2" disabled={loading}>
                      <FiCheckCircle size={14}/> Mark Complete
                    </Button>
                  )}
                  {canReject && (
                    <Button style={s.rejectBtn} onClick={() => setShowRejectModal(true)}
                      className="d-flex align-items-center gap-2" disabled={loading}>
                      <FiX size={14}/> Override Reject
                    </Button>
                  )}
                </div>
              )}
            </div>

            {/* Auto-accept banner */}
            <div className="mb-4">
              <AutoAcceptBanner referral={referral}/>
            </div>

            <Row className="g-4">
              {/* Left column */}
              <Col xs={12} xl={8}>
                {/* Referral details */}
                <Card style={s.card} className="mb-4">
                  <Card.Header style={s.cardHeader}>
                    <FiActivity style={{marginRight:6}}/> Referral Details
                  </Card.Header>
                  <Card.Body style={s.cardBody}>
                    <Row>
                      <Col xs={12} md={6}>
                        <InfoRow icon={<FiUser size={15}/>}   label="Patient"              value={referral.patientName}/>
                        <InfoRow icon={<FiMapPin size={15}/>} label="Source Hospital"      value={referral.sourceHospital}/>
                        <InfoRow icon={<FiMapPin size={15}/>} label="Destination Hospital" value={referral.destHospital}/>
                        <InfoRow icon={<FiUser size={15}/>}   label="Attending Doctor"     value={referral.doctor}/>
                        {referral.overrideReason && (
                          <InfoRow icon={<FiAlertCircle size={15}/>} label="Override Reason" value={referral.overrideReason}/>
                        )}
                      </Col>
                      <Col xs={12} md={6}>
                        <div style={s.infoRow}>
                          <div style={s.infoIcon}><FiActivity size={15}/></div>
                          <div style={{ flex:1 }}>
                            <p style={s.infoLabel}>Severity / Criticality Score</p>
                            <div style={{ marginTop:4 }}><SeverityBar score={referral.severity}/></div>
                          </div>
                        </div>
                        <div style={s.infoRow}>
                          <div style={s.infoIcon}><FiAlertCircle size={15}/></div>
                          <div>
                            <p style={s.infoLabel}>Priority</p>
                            <div style={{ marginTop:4 }}><PriorityBadge priority={referral.priority}/></div>
                          </div>
                        </div>
                        {eta && (
                          <InfoRow icon={<FiClock size={15}/>} label="Estimated Transfer Time" value={`~${eta.mins} min (${eta.distKm} km)`}/>
                        )}
                        <InfoRow icon={<FiShield size={15}/>} label="Accepted By" value={referral.acceptedBy || "Pending"}/>
                      </Col>
                    </Row>

                    <div style={s.reasonBox}>
                      <p style={s.reasonLabel}>Reason for Referral</p>
                      <p style={s.reasonText}>{referral.reason}</p>
                    </div>
                  </Card.Body>
                </Card>

                {/* Map */}
                <Card style={s.card}>
                  <Card.Header style={s.cardHeader}>
                    <FiMapPin style={{marginRight:6}}/> Transfer Route
                    {eta && (
                      <span style={s.etaBadge}>
                        <FiClock size={11} style={{marginRight:4}}/>~{eta.mins} min · {eta.distKm} km
                      </span>
                    )}
                  </Card.Header>
                  <Card.Body style={{ padding:0, overflow:"hidden", borderRadius:"0 0 10px 10px" }}>
                    <MapContainer center={mapCenter} zoom={12}
                      style={{ height:300, width:"100%" }} scrollWheelZoom={false}>
                      <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/>
                      {srcHospital && (
                        <Marker position={[srcHospital.lat, srcHospital.lng]} icon={makeIcon("blue")}>
                          <Popup><strong>SOURCE</strong><br/>{srcHospital.name}</Popup>
                        </Marker>
                      )}
                      {dstHospital && (
                        <Marker position={[dstHospital.lat, dstHospital.lng]} icon={makeIcon("red")}>
                          <Popup><strong>DESTINATION</strong><br/>{dstHospital.name}</Popup>
                        </Marker>
                      )}
                      {routeLine.length === 2 && (
                        <Polyline positions={routeLine}
                          pathOptions={{ color:"#2563a8", weight:3, dashArray:"8 6", opacity:0.8 }}/>
                      )}
                    </MapContainer>
                    <div style={s.mapLegend}>
                      <span style={s.legendItem}><span style={{ ...s.legendDot, backgroundColor:"#2563a8" }}/> Source: {referral.sourceHospital}</span>
                      <span style={s.legendItem}><span style={{ ...s.legendDot, backgroundColor:"#dc2626" }}/> Destination: {referral.destHospital}</span>
                    </div>
                  </Card.Body>
                </Card>
              </Col>

              {/* Right column — timeline */}
              <Col xs={12} xl={4}>
                <Card style={s.card}>
                  <Card.Header style={s.cardHeader}>
                    <FiClock style={{marginRight:6}}/> Decision Timeline
                  </Card.Header>
                  <Card.Body style={s.cardBody}>
                    {referral.timeline.map((item,i) => (
                      <TimelineItem
                        key={i}
                        status={item.status}
                        time={item.time}
                        note={item.note}
                        by={item.by}
                        isLast={i === referral.timeline.length - 1}
                      />
                    ))}
                  </Card.Body>
                </Card>
              </Col>
            </Row>

          </Container>
        </main>
      </div>

      {/* Manual Accept Modal */}
      <Modal show={showAcceptModal} onHide={() => setShowAcceptModal(false)} centered>
        <Modal.Header closeButton style={s.modalHeader}>
          <Modal.Title style={s.modalTitle}>
            <FiCheckCircle size={15} style={{marginRight:8, color:"#0e9f8e"}}/>
            Manually Accept Referral
          </Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ padding:24 }}>
          <div style={{ ...s.banner, backgroundColor:"#f0fdf4", border:"1px solid #bbf7d0", marginBottom:16 }}>
            <FiCheckCircle size={14} style={{ color:"#16a34a", marginRight:8 }}/>
            <p style={{ margin:0, fontSize:"0.85rem", color:"#166534" }}>
              You are manually accepting referral <strong>{referral.id}</strong> for patient <strong>{referral.patientName}</strong>. This confirms that your hospital can receive the patient.
            </p>
          </div>
        </Modal.Body>
        <Modal.Footer style={s.modalFooter}>
          <Button variant="outline-secondary" style={s.cancelBtn} onClick={() => setShowAcceptModal(false)}>Cancel</Button>
          <Button style={s.acceptBtn} onClick={handleManualAccept} disabled={loading}
            className="d-flex align-items-center gap-2">
            {loading ? <><Spinner as="span" animation="border" size="sm"/> Accepting...</> : <><FiCheckCircle size={14}/> Confirm Accept</>}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Override Reject Modal */}
      <Modal show={showRejectModal} onHide={() => setShowRejectModal(false)} centered>
        <Modal.Header closeButton style={s.modalHeader}>
          <Modal.Title style={s.modalTitle}>
            <FiX size={15} style={{marginRight:8, color:"#dc2626"}}/>
            Override — Reject Referral {referral.id}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ padding:24 }}>
          <div style={{ ...s.banner, backgroundColor:"#fef2f2", border:"1px solid #fecaca", marginBottom:16 }}>
            <FiAlertCircle size={14} style={{ color:"#dc2626", marginRight:8 }}/>
            <p style={{ margin:0, fontSize:"0.85rem", color:"#991b1b" }}>
              This will override the system decision and reject the referral. The source hospital will be notified immediately. Please provide a clear reason.
            </p>
          </div>
          <Form.Group>
            <Form.Label style={s.label}>Rejection Reason <span style={{ color:"#dc2626" }}>*</span></Form.Label>
            <Form.Control as="textarea" rows={4}
              placeholder="e.g. ICU capacity dropped below threshold. Patient redirected to KNH."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              style={{ fontSize:"0.9rem", borderColor:"#e5e7eb", borderRadius:8 }}/>
          </Form.Group>
        </Modal.Body>
        <Modal.Footer style={s.modalFooter}>
          <Button variant="outline-secondary" style={s.cancelBtn} onClick={() => setShowRejectModal(false)}>Cancel</Button>
          <Button style={s.rejectBtn} onClick={handleReject} disabled={loading}
            className="d-flex align-items-center gap-2">
            {loading ? <><Spinner as="span" animation="border" size="sm"/> Rejecting...</> : <><FiX size={14}/> Confirm Rejection</>}
          </Button>
        </Modal.Footer>
      </Modal>

    </div>
  );
};

const s = {
  appWrapper:    { display:"flex", flexDirection:"column", minHeight:"100vh", backgroundColor:"#f0f4f8" },
  bodyWrapper:   { display:"flex", flex:1 },
  mainContent:   { flex:1, padding:"28px 24px", marginLeft:"240px", backgroundColor:"#f0f4f8" },
  pageHeader:    { display:"flex", alignItems:"flex-start", justifyContent:"space-between", flexWrap:"wrap", gap:12, marginBottom:20, paddingBottom:16, borderBottom:"1px solid #e5e7eb" },
  pageTitle:     { fontSize:"1.35rem", fontWeight:700, color:"#1f2937", marginBottom:2, display:"flex", alignItems:"center", flexWrap:"wrap", gap:8 },
  pageSubtitle:  { fontSize:"0.85rem", color:"#6b7280", margin:0 },
  backBtn:       { fontSize:"0.82rem", borderRadius:7, borderColor:"#e5e7eb", color:"#6b7280" },
  autoBadge:     { fontSize:"0.7rem", fontWeight:700, backgroundColor:"#eaf0fb", color:"#2563a8", padding:"2px 8px", borderRadius:20, border:"1px solid #d1dce8" },
  acceptBtn:     { height:38, fontSize:"0.85rem", fontWeight:600, borderRadius:8, backgroundColor:"#0e9f8e", border:"none", padding:"0 16px", color:"#fff" },
  completeBtn:   { height:38, fontSize:"0.85rem", fontWeight:600, borderRadius:8, backgroundColor:"#16a34a", border:"none", padding:"0 16px", color:"#fff" },
  rejectBtn:     { height:38, fontSize:"0.85rem", fontWeight:600, borderRadius:8, backgroundColor:"#dc2626", border:"none", padding:"0 16px", color:"#fff" },
  primaryBtn:    { height:42, fontSize:"0.9rem", fontWeight:600, borderRadius:8, backgroundColor:"#2563a8", border:"none", marginTop:16 },
  card:          { border:"1px solid #e5e7eb", borderRadius:12, boxShadow:"0 1px 4px rgba(0,0,0,0.06)", backgroundColor:"#fff" },
  cardHeader:    { backgroundColor:"#f8fafc", borderBottom:"1px solid #e5e7eb", fontSize:"0.88rem", fontWeight:600, color:"#374151", padding:"12px 18px", borderRadius:"12px 12px 0 0", display:"flex", alignItems:"center" },
  cardBody:      { padding:"20px 22px" },
  banner:        { display:"flex", alignItems:"flex-start", borderRadius:8, padding:"12px 14px", fontSize:"0.83rem", lineHeight:1.5 },
  bannerTitle:   { fontSize:"0.88rem", fontWeight:700, margin:"0 0 3px" },
  bannerText:    { fontSize:"0.82rem", color:"#6b7280", margin:0 },
  infoRow:       { display:"flex", alignItems:"flex-start", gap:12, marginBottom:18 },
  infoIcon:      { width:32, height:32, backgroundColor:"#eaf0fb", borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center", color:"#2563a8", flexShrink:0 },
  infoLabel:     { fontSize:"0.72rem", fontWeight:600, color:"#9ca3af", textTransform:"uppercase", letterSpacing:"0.05em", margin:0 },
  infoValue:     { fontSize:"0.9rem", fontWeight:500, color:"#1f2937", margin:0, marginTop:2 },
  reasonBox:     { backgroundColor:"#f8fafc", borderRadius:8, padding:"14px 16px", border:"1px solid #e5e7eb", marginTop:4 },
  reasonLabel:   { fontSize:"0.72rem", fontWeight:600, color:"#9ca3af", textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:6 },
  reasonText:    { fontSize:"0.9rem", color:"#374151", lineHeight:1.7, margin:0 },
  etaBadge:      { marginLeft:"auto", fontSize:"0.78rem", backgroundColor:"#eaf0fb", color:"#2563a8", padding:"3px 10px", borderRadius:20, fontWeight:600, display:"flex", alignItems:"center" },
  mapLegend:     { display:"flex", gap:20, padding:"10px 16px", backgroundColor:"#f8fafc", borderTop:"1px solid #e5e7eb", flexWrap:"wrap" },
  legendItem:    { display:"flex", alignItems:"center", gap:6, fontSize:"0.78rem", color:"#4b5563", fontWeight:500 },
  legendDot:     { width:10, height:10, borderRadius:"50%", flexShrink:0 },
  timelineStatus:{ fontSize:"0.85rem", fontWeight:700, margin:0 },
  timelineNote:  { fontSize:"0.82rem", color:"#4b5563", margin:0, marginTop:2 },
  timelineTime:  { fontSize:"0.75rem", color:"#9ca3af", margin:0, marginTop:3 },
  notFound:      { display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", minHeight:"60vh", textAlign:"center" },
  modalHeader:   { borderBottom:"1px solid #e5e7eb", padding:"16px 24px" },
  modalTitle:    { fontSize:"1rem", fontWeight:600, color:"#1f2937", display:"flex", alignItems:"center" },
  modalFooter:   { borderTop:"1px solid #e5e7eb", padding:"12px 20px", display:"flex", justifyContent:"flex-end", gap:8 },
  label:         { fontSize:"0.78rem", fontWeight:600, color:"#374151", textTransform:"uppercase", letterSpacing:"0.04em", marginBottom:6, display:"block" },
  cancelBtn:     { fontSize:"0.85rem", borderRadius:8, borderColor:"#e5e7eb", color:"#6b7280" },
};

export default ReferralDetail;
