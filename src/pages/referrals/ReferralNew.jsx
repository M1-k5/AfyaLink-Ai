/**
 * ReferralNew.jsx — /referrals/new
 * ----------------------------------
 * AI-powered referral creation with hospital ranking engine.
 *
 * RANKING ALGORITHM (weights):
 *   Bed availability     30%
 *   ICU availability     25%
 *   Blood inventory      15%
 *   Specialist match     15%
 *   Ambulance available  10%
 *   Distance / ETA        5%
 *
 * OVERRIDE LOGIC:
 *   If doctor picks a hospital that is NOT the top recommendation,
 *   they must provide a reason before submitting.
 *
 * API INTEGRATION:
 *   POST /api/referrals/ → create referral with override fields
 */

import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import {
  Container, Row, Col, Card, Form,
  Button, Spinner, Modal, Badge
} from "react-bootstrap";
import {
  FiArrowLeft, FiSend, FiAlertCircle, FiAlertTriangle,
  FiHeart, FiDroplet, FiUsers, FiTruck,
  FiMapPin, FiClock, FiCheckCircle, FiStar,
  FiInfo, FiRefreshCw
} from "react-icons/fi";
import { toast } from "react-toastify";
import AppNavbar  from "../../components/common/Navbar";
import Sidebar    from "../../components/common/Sidebar";
import { SeverityBar } from "../../components/referrals/ReferralUtils";
import { HOSPITALS, MOCK_PATIENTS } from "../../data/mockData";
import { useAuth } from "../../context/AuthContext";

// ─────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────
const BLOOD_GROUPS   = ["A+","A-","B+","B-","AB+","AB-","O+","O-"];
const PRIORITIES     = ["High","Medium","Low"];

const OVERRIDE_REASONS = [
  "Clinical judgment: patient needs specialist not available at recommended hospital",
  "Patient preference: patient/family requested specific hospital",
  "Insurance/coverage: patient's insurance only covers this hospital",
  "Bed availability concern: recommended hospital may not have actual bed available",
  "Distance/accessibility: recommended hospital is too far for patient condition",
  "Previous history: patient has established care at chosen hospital",
  "Other",
];

// Simulated ambulance availability per hospital (mock)
const AMBULANCE_AVAILABILITY = {
  1:true, 2:true, 3:false, 4:true, 5:true,
  6:false, 7:true, 8:false, 9:true, 10:true,
  11:true, 12:false,
};

// ─────────────────────────────────────────
// AI RANKING ENGINE
// ─────────────────────────────────────────

/** Haversine distance in km between two lat/lng points */
const distanceKm = (lat1, lng1, lat2, lng2) => {
  const R    = 6371;
  const dLat = ((lat2-lat1)*Math.PI)/180;
  const dLng = ((lng2-lng1)*Math.PI)/180;
  const a    = Math.sin(dLat/2)**2 +
    Math.cos((lat1*Math.PI)/180)*Math.cos((lat2*Math.PI)/180)*Math.sin(dLng/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
};

/** ETA in minutes assuming 40 km/h average */
const etaMins = (dist) => Math.round((dist/40)*60);

/**
 * rankHospitals — scores and ranks hospitals based on patient needs
 * @param {object} needs - { bloodGroup, needsICU, specialistKeyword, sourceHospital }
 * @returns {array} sorted list of { hospital, score, breakdown, distKm, eta }
 */
const rankHospitals = (needs, sourceHospital) => {
  return HOSPITALS
    .filter((h) => h.id !== sourceHospital?.id) // exclude source
    .map((h) => {
      // ── Bed availability (30%) ──
      const bedPct  = h.beds.total > 0 ? h.beds.available / h.beds.total : 0;
      const bedScore = Math.min(bedPct * 1.5, 1); // boost: >67% = full score

      // ── ICU availability (25%) ──
      const icuPct   = h.icu.total > 0 ? h.icu.available / h.icu.total : 0;
      const icuScore = needs.needsICU ? Math.min(icuPct * 1.5, 1) : (icuPct > 0 ? 0.8 : 0.5);

      // ── Blood inventory (15%) ──
      const bloodUnits = needs.bloodGroup ? (h.blood[needs.bloodGroup] || 0) : 0;
      const bloodScore = needs.bloodGroup
        ? Math.min(bloodUnits / 20, 1)   // 20+ units = full score
        : 0.8;                            // not needed = neutral

      // ── Specialist match (15%) ──
      const specScore = needs.specialistKeyword
        ? (h.specialists.some((s) =>
            s.toLowerCase().includes(needs.specialistKeyword.toLowerCase())
          ) ? 1 : 0.2)
        : 0.7; // not specified = neutral

      // ── Ambulance availability (10%) ──
      const ambScore = AMBULANCE_AVAILABILITY[h.id] ? 1 : 0.3;

      // ── Distance / ETA (5%) ──
      const dist      = sourceHospital
        ? distanceKm(sourceHospital.lat, sourceHospital.lng, h.lat, h.lng)
        : 10;
      const distScore = Math.max(0, 1 - dist/100); // penalise > 100km

      // ── Weighted total ──
      const total =
        bedScore   * 0.30 +
        icuScore   * 0.25 +
        bloodScore * 0.15 +
        specScore  * 0.15 +
        ambScore   * 0.10 +
        distScore  * 0.05;

      return {
        hospital: h,
        score:    Math.round(total * 100),
        distKm:   dist.toFixed(1),
        eta:      etaMins(dist),
        breakdown: {
          beds:      Math.round(bedScore   * 100),
          icu:       Math.round(icuScore   * 100),
          blood:     Math.round(bloodScore * 100),
          specialist:Math.round(specScore  * 100),
          ambulance: Math.round(ambScore   * 100),
          distance:  Math.round(distScore  * 100),
        },
      };
    })
    .sort((a,b) => b.score - a.score);
};

// ─────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────
const FieldErr = ({ message }) => message
  ? <p style={st.fieldErr}><FiAlertCircle size={11}/> {message}</p>
  : null;

const scoreColor = (score) =>
  score >= 80 ? "#16a34a" : score >= 60 ? "#d97706" : "#dc2626";

const scoreBg = (score) =>
  score >= 80 ? "#dcfce7" : score >= 60 ? "#fef9c3" : "#fef2f2";

const BreakdownBar = ({ label, value, icon }) => (
  <div style={st.breakdownRow}>
    <span style={st.breakdownLabel}>{icon} {label}</span>
    <div style={st.breakdownBarWrap}>
      <div style={{ ...st.breakdownBar, width:`${value}%`, backgroundColor: scoreColor(value) }}/>
    </div>
    <span style={{ ...st.breakdownPct, color: scoreColor(value) }}>{value}%</span>
  </div>
);

// ─────────────────────────────────────────
// HOSPITAL RECOMMENDATION CARD
// ─────────────────────────────────────────
const HospitalCard = ({ ranked, index, isSelected, isTop, onSelect }) => {
  const { hospital, score, distKm, eta, breakdown } = ranked;
  const [expanded, setExpanded] = useState(false);
  const color = scoreColor(score);
  const bg    = scoreBg(score);

  return (
    <Card style={{
      ...st.recCard,
      borderLeft: `4px solid ${color}`,
      outline: isSelected ? `2px solid ${color}` : "none",
      backgroundColor: isSelected ? bg : "#fff",
    }}>
      <Card.Body style={{ padding:"16px 18px" }}>
        <Row className="align-items-start g-2">

          {/* Rank + Score */}
          <Col xs="auto">
            <div style={st.rankWrap}>
              {isTop && <FiStar size={12} color="#d97706" style={{ marginBottom:2 }}/>}
              <span style={st.rankNum}>#{index+1}</span>
            </div>
            <div style={{ ...st.scoreCircle, backgroundColor:bg, color, border:`2px solid ${color}` }}>
              <span style={st.scoreNum}>{score}%</span>
              <span style={st.scoreLabel}>match</span>
            </div>
          </Col>

          {/* Hospital info */}
          <Col>
            <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
              <h6 style={st.hospName}>{hospital.name}</h6>
              {isTop && (
                <span style={st.topBadge}>⭐ AI Top Pick</span>
              )}
              <Badge bg="secondary" style={{ fontSize:"0.68rem" }}>{hospital.level}</Badge>
            </div>
            <p style={st.hospMeta}>
              <FiMapPin size={11} style={{marginRight:3}}/>{hospital.county}
              <span style={st.metaSep}>·</span>
              <FiClock size={11} style={{marginRight:3}}/>~{eta} min ({distKm} km)
            </p>

            {/* Quick resource indicators */}
            <div style={st.quickStats}>
              <span style={st.quickStat}>
                <FiHeart size={11} style={{marginRight:3, color:"#0e9f8e"}}/>
                Beds: {hospital.beds.available}/{hospital.beds.total}
              </span>
              <span style={st.quickStat}>
                <FiAlertCircle size={11} style={{marginRight:3, color:"#d97706"}}/>
                ICU: {hospital.icu.available}/{hospital.icu.total}
              </span>
              <span style={st.quickStat}>
                <FiTruck size={11} style={{marginRight:3, color: AMBULANCE_AVAILABILITY[hospital.id]?"#16a34a":"#dc2626"}}/>
                Ambulance: {AMBULANCE_AVAILABILITY[hospital.id] ? "Available" : "Unavailable"}
              </span>
            </div>

            {/* Expandable breakdown */}
            <button style={st.expandBtn} onClick={() => setExpanded(!expanded)}>
              {expanded ? "Hide breakdown ▲" : "Show breakdown ▼"}
            </button>

            {expanded && (
              <div style={st.breakdownWrap}>
                <BreakdownBar label="Beds"       value={breakdown.beds}       icon="🛏"/>
                <BreakdownBar label="ICU"        value={breakdown.icu}        icon="🏥"/>
                <BreakdownBar label="Blood"      value={breakdown.blood}      icon="🩸"/>
                <BreakdownBar label="Specialist" value={breakdown.specialist} icon="👨‍⚕️"/>
                <BreakdownBar label="Ambulance"  value={breakdown.ambulance}  icon="🚑"/>
                <BreakdownBar label="Distance"   value={breakdown.distance}   icon="📍"/>
              </div>
            )}
          </Col>

          {/* Select button */}
          <Col xs="auto" className="text-end">
            <Button
              size="sm"
              style={{
                ...st.selectBtn,
                backgroundColor: isSelected ? color : "#f8fafc",
                color: isSelected ? "#fff" : color,
                border: `1.5px solid ${color}`,
              }}
              onClick={() => onSelect(hospital)}
            >
              {isSelected ? <><FiCheckCircle size={13}/> Selected</> : "Select"}
            </Button>
          </Col>
        </Row>
      </Card.Body>
    </Card>
  );
};

// ─────────────────────────────────────────
// OVERRIDE MODAL
// ─────────────────────────────────────────
const OverrideModal = ({ show, onConfirm, onCancel, topHospital, chosenHospital }) => {
  const [reason,    setReason]    = useState("");
  const [freeText,  setFreeText]  = useState("");

  const handleConfirm = () => {
    if (!reason) { toast.error("Please select a reason for the override."); return; }
    const finalReason = reason === "Other" ? freeText.trim() : reason;
    if (!finalReason) { toast.error("Please describe your reason."); return; }
    onConfirm(finalReason);
    setReason(""); setFreeText("");
  };

  return (
    <Modal show={show} onHide={onCancel} centered size="md">
      <Modal.Header closeButton style={st.modalHeader}>
        <Modal.Title style={st.modalTitle}>
          <FiAlertTriangle size={16} style={{marginRight:8, color:"#d97706"}}/>
          Override AI Recommendation
        </Modal.Title>
      </Modal.Header>
      <Modal.Body style={{ padding:24 }}>

        {/* Warning banner */}
        <div style={st.overrideBanner}>
          <FiAlertTriangle size={14} style={{color:"#d97706", marginRight:10, flexShrink:0}}/>
          <div>
            <p style={{...st.overrideTitle, color:"#92400e"}}>Non-recommended hospital selected</p>
            <p style={st.overrideText}>
              AI recommended <strong>{topHospital?.name}</strong> as the best match.
              You have selected <strong>{chosenHospital?.name}</strong>.
              Please provide a clinical reason for this override — it will be logged in the referral timeline.
            </p>
          </div>
        </div>

        <Form.Group className="mb-3">
          <Form.Label style={st.label}>
            Override Reason <span style={{color:"#dc2626"}}>*</span>
          </Form.Label>
          <Form.Select style={st.input} value={reason}
            onChange={(e) => setReason(e.target.value)}>
            <option value="">— Select a reason —</option>
            {OVERRIDE_REASONS.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </Form.Select>
        </Form.Group>

        {reason === "Other" && (
          <Form.Group>
            <Form.Label style={st.label}>
              Describe your reason <span style={{color:"#dc2626"}}>*</span>
            </Form.Label>
            <Form.Control
              as="textarea" rows={3}
              style={{...st.input, height:"auto", fontSize:"0.88rem"}}
              placeholder="Please provide a detailed clinical reason..."
              value={freeText}
              onChange={(e) => setFreeText(e.target.value)}
            />
          </Form.Group>
        )}

        <p style={st.auditNote}>
          <FiInfo size={12} style={{marginRight:4}}/>
          This override will be recorded as: "🔄 Doctor overrode AI recommendation: [reason]" in the referral timeline.
        </p>
      </Modal.Body>
      <Modal.Footer style={st.modalFooter}>
        <Button variant="outline-secondary" style={st.cancelBtn} onClick={onCancel}>
          Cancel — Go back
        </Button>
        <Button style={st.confirmOverrideBtn} onClick={handleConfirm}
          className="d-flex align-items-center gap-2">
          <FiCheckCircle size={14}/> Confirm Override
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

// ─────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────
const ReferralNew = () => {
  const navigate      = useNavigate();
  const { user, getHospitalId } = useAuth();

  // Source hospital (doctor's hospital)
  const sourceHospital = HOSPITALS.find((h) => h.id === getHospitalId());

  // Form state
  const { register, handleSubmit, watch, formState:{ errors } } = useForm({
    defaultValues: {
      patientId:"", priority:"Medium", reason:"",
      needsICU: false, bloodGroup:"", specialistKeyword:"",
    },
  });

  // Severity / criticality score
  const [severity,        setSeverity]        = useState(50);

  // AI ranking state
  const [ranked,          setRanked]          = useState([]);
  const [hasRanked,       setHasRanked]       = useState(false);
  const [selectedHospital,setSelectedHospital]= useState(null);
  const [manualMode,      setManualMode]      = useState(false);
  const [manualHospital,  setManualHospital]  = useState("");

  // Override state
  const [showOverride,    setShowOverride]    = useState(false);
  const [overrideReason,  setOverrideReason]  = useState(null);
  const [pendingSubmit,   setPendingSubmit]   = useState(null);

  // Loading
  const [loading,         setLoading]         = useState(false);
  const [ranking,         setRanking]         = useState(false);

  const watchNeedsICU    = watch("needsICU");
  const watchBloodGroup  = watch("bloodGroup");
  const watchSpecialist  = watch("specialistKeyword");

  // Top recommendation
  const topRec = ranked[0]?.hospital;

  // Is selected hospital an override?
  const isOverride = selectedHospital && topRec && selectedHospital.id !== topRec.id;

  // ── Run AI ranking ──
  const handleRankHospitals = async () => {
    setRanking(true);
    // Simulate AI processing delay
    await new Promise((r) => setTimeout(r, 1200));
    const results = rankHospitals({
      needsICU:          watchNeedsICU,
      bloodGroup:        watchBloodGroup,
      specialistKeyword: watchSpecialist,
    }, sourceHospital);
    setRanked(results.slice(0, 5)); // show top 5
    setHasRanked(true);
    setRanking(false);
    setSelectedHospital(null);
    setOverrideReason(null);
    toast.success("AI ranking complete — top 5 hospitals shown.");
  };

  // ── Handle hospital selection ──
  const handleSelectHospital = (hospital) => {
    setSelectedHospital(hospital);
    setOverrideReason(null); // reset override if they change selection
  };

  // ── Final submit ──
  const onSubmit = async (data) => {
    // Validate source hospital
    if (!sourceHospital) {
      toast.error("Your account has no hospital assigned. Contact System Admin.");
      return;
    }

    const destHospital = manualMode
      ? HOSPITALS.find((h) => h.id === Number(manualHospital))
      : selectedHospital;

    if (!destHospital) {
      toast.error(
        hasRanked
          ? "Please click 'Select' on one of the recommended hospitals."
          : "Please click 'Get Recommendations' then select a hospital, or use manual selection."
      );
      return;
    }

    if (destHospital.id === sourceHospital.id) {
      toast.error("Source and destination hospitals cannot be the same.");
      return;
    }

    // Check if override needed and not yet confirmed
    const needsOverride = !manualMode && isOverride && !overrideReason;
    if (needsOverride) {
      setPendingSubmit(data);
      setShowOverride(true);
      return;
    }

    await submitReferral(data, destHospital);
  };

  const submitReferral = async (data, destHospital) => {
    setLoading(true);
    try {
      // API INTEGRATION: await api.post("/referrals/", referralPayload);
      await new Promise((r) => setTimeout(r, 1500));

      const newId = `REF-${Date.now().toString().slice(-4)}`;
      const referralPayload = {
        id:                newId,
        patientId:         data.patientId,
        sourceHospitalId:  sourceHospital?.id,
        destHospitalId:    destHospital.id,
        severity,
        priority:          data.priority,
        reason:            data.reason,
        doctor:            user?.name,
        // AI fields
        topRecommendation: topRec?.id || null,
        selectedHospital:  destHospital.id,
        isOverride:        isOverride && !manualMode,
        overrideReason:    overrideReason || null,
        overrideTimestamp: overrideReason ? new Date().toISOString() : null,
        createdAt:         new Date().toISOString(),
      };

      console.log("Referral payload:", referralPayload);
      toast.success(`Referral ${newId} created successfully!`);
      navigate("/referrals");
    } catch {
      toast.error("Failed to create referral. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleOverrideConfirm = async (reason) => {
    setOverrideReason(reason);
    setShowOverride(false);
    if (pendingSubmit) {
      await submitReferral(pendingSubmit, selectedHospital);
      setPendingSubmit(null);
    }
  };

  return (
    <div style={st.appWrapper}>
      <AppNavbar/>
      <div style={st.bodyWrapper}>
        <Sidebar/>
        <main style={st.mainContent}>
          <Container fluid>

            {/* Header */}
            <div style={st.pageHeader}>
              <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                <Button variant="outline-secondary" size="sm" style={st.backBtn}
                  onClick={() => navigate("/referrals")}
                  className="d-flex align-items-center gap-1">
                  <FiArrowLeft size={14}/> Back
                </Button>
                <div>
                  <h2 style={st.pageTitle}>Create New Referral</h2>
                  <p style={st.pageSubtitle}>
                    {sourceHospital?.name} · AI-assisted hospital recommendation
                  </p>
                </div>
              </div>
            </div>

            <Form onSubmit={handleSubmit(onSubmit)} noValidate>
              <Row className="g-4">

                {/* ── LEFT COLUMN ── */}
                <Col xs={12} xl={7}>

                  {/* Patient & Clinical Details */}
                  <Card style={st.card} className="mb-4">
                    <Card.Header style={st.cardHeader}>
                      Patient & Clinical Details
                    </Card.Header>
                    <Card.Body style={st.cardBody}>
                      <Row className="g-3">

                        {/* Patient */}
                        <Col xs={12}>
                          <Form.Label style={st.label}>
                            Patient <span style={st.req}>*</span>
                          </Form.Label>
                          <Form.Select style={st.input} isInvalid={!!errors.patientId}
                            {...register("patientId",{ required:"Please select a patient" })}>
                            <option value="">— Select registered patient —</option>
                            {MOCK_PATIENTS.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name} ({p.id}) · {p.bloodGroup}
                              </option>
                            ))}
                          </Form.Select>
                          <FieldErr message={errors.patientId?.message}/>
                        </Col>

                        {/* Priority */}
                        <Col xs={12} md={4}>
                          <Form.Label style={st.label}>Priority <span style={st.req}>*</span></Form.Label>
                          <Form.Select style={st.input} {...register("priority")}>
                            {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                          </Form.Select>
                        </Col>

                        {/* Blood group needed */}
                        <Col xs={12} md={4}>
                          <Form.Label style={st.label}>Blood Group Needed</Form.Label>
                          <Form.Select style={st.input} {...register("bloodGroup")}>
                            <option value="">Not required</option>
                            {BLOOD_GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
                          </Form.Select>
                        </Col>

                        {/* ICU needed */}
                        <Col xs={12} md={4} className="d-flex align-items-end">
                          <Form.Check
                            type="switch"
                            label="ICU Required"
                            style={{ fontSize:"0.9rem", fontWeight:500, color:"#374151" }}
                            {...register("needsICU")}
                          />
                        </Col>

                        {/* Specialist keyword */}
                        <Col xs={12}>
                          <Form.Label style={st.label}>Specialist Required</Form.Label>
                          <Form.Control style={st.input}
                            placeholder="e.g. Neurosurgery, Cardiology, Paediatrics..."
                            {...register("specialistKeyword")}/>
                          <p style={st.hint}>Used to match hospitals with the required specialist on staff</p>
                        </Col>

                        {/* Criticality score */}
                        <Col xs={12}>
                          <Form.Label style={st.label}>
                            Criticality Score —{" "}
                            <span style={{ color: scoreColor(severity), fontWeight:700 }}>
                              {severity}%
                            </span>
                          </Form.Label>
                          <Form.Range min={0} max={100} step={1}
                            value={severity}
                            onChange={(e) => setSeverity(Number(e.target.value))}
                            style={{ marginBottom:8 }}/>
                          <SeverityBar score={severity}/>
                          <p style={st.hint}>
                            0–39: Low &nbsp;|&nbsp; 40–59: Medium &nbsp;|&nbsp;
                            60–79: High &nbsp;|&nbsp; 80–100: Critical
                          </p>
                        </Col>

                        {/* Reason */}
                        <Col xs={12}>
                          <Form.Label style={st.label}>
                            Reason for Referral <span style={st.req}>*</span>
                          </Form.Label>
                          <Form.Control as="textarea" rows={4}
                            style={{ ...st.input, height:"auto", resize:"vertical" }}
                            placeholder="Describe the clinical reason for this referral..."
                            isInvalid={!!errors.reason}
                            {...register("reason",{
                              required:"Reason is required",
                              minLength:{ value:20, message:"Please provide at least 20 characters" },
                            })}/>
                          <FieldErr message={errors.reason?.message}/>
                        </Col>

                      </Row>
                    </Card.Body>
                  </Card>

                  {/* AI Ranking */}
                  <Card style={st.card} className="mb-4">
                    <Card.Header style={{ ...st.cardHeader, justifyContent:"space-between" }}>
                      <span>🤖 AI Hospital Recommendations</span>
                      <Button size="sm" style={st.rankBtn}
                        onClick={handleRankHospitals} disabled={ranking}
                        className="d-flex align-items-center gap-2" type="button">
                        {ranking
                          ? <><Spinner as="span" animation="border" size="sm"/> Ranking...</>
                          : <><FiRefreshCw size={13}/>{hasRanked ? "Re-rank" : "Get Recommendations"}</>
                        }
                      </Button>
                    </Card.Header>
                    <Card.Body style={{ padding:"16px" }}>
                      {!hasRanked ? (
                        <div style={st.emptyRank}>
                          <p style={{ color:"#9ca3af", fontSize:"0.88rem", margin:0 }}>
                            Fill in patient needs above, then click <strong>"Get Recommendations"</strong> to
                            see AI-ranked hospitals based on resources, distance and specialist availability.
                          </p>
                        </div>
                      ) : (
                        <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                          {ranked.map((r, i) => (
                            <HospitalCard
                              key={r.hospital.id}
                              ranked={r}
                              index={i}
                              isTop={i === 0}
                              isSelected={selectedHospital?.id === r.hospital.id}
                              onSelect={handleSelectHospital}
                            />
                          ))}
                        </div>
                      )}

                      {/* Override indicator */}
                      {isOverride && !overrideReason && (
                        <div style={{ ...st.overrideBanner, marginTop:12 }}>
                          <FiAlertTriangle size={14} style={{color:"#d97706", marginRight:8, flexShrink:0}}/>
                          <p style={{ margin:0, fontSize:"0.83rem", color:"#92400e" }}>
                            You selected <strong>{selectedHospital?.name}</strong> instead of the
                            AI top pick (<strong>{topRec?.name}</strong>).
                            You will be asked to provide a reason when you submit.
                          </p>
                        </div>
                      )}

                      {/* Override confirmed indicator */}
                      {isOverride && overrideReason && (
                        <div style={{ ...st.overrideBanner, backgroundColor:"#f0fdf4", border:"1px solid #bbf7d0", marginTop:12 }}>
                          <FiCheckCircle size={14} style={{color:"#16a34a", marginRight:8, flexShrink:0}}/>
                          <p style={{ margin:0, fontSize:"0.83rem", color:"#166534" }}>
                            Override confirmed: <em>"{overrideReason}"</em>
                          </p>
                        </div>
                      )}

                      {/* Manual selection toggle */}
                      <div style={st.manualToggle}>
                        <button type="button" style={st.manualToggleBtn}
                          onClick={() => { setManualMode(!manualMode); setSelectedHospital(null); }}>
                          {manualMode ? "← Use AI recommendations" : "Choose hospital manually instead"}
                        </button>
                      </div>

                      {/* Manual hospital dropdown */}
                      {manualMode && (
                        <div style={{ marginTop:10 }}>
                          <Form.Label style={st.label}>
                            Select Hospital Manually <span style={st.req}>*</span>
                          </Form.Label>
                          <Form.Select style={st.input} value={manualHospital}
                            onChange={(e) => setManualHospital(e.target.value)}>
                            <option value="">— Select destination hospital —</option>
                            {HOSPITALS
                              .filter((h) => h.id !== sourceHospital?.id)
                              .map((h) => (
                                <option key={h.id} value={h.id}>
                                  {h.name} ({h.county}) — Beds: {h.beds.available}/{h.beds.total}
                                </option>
                              ))}
                          </Form.Select>
                        </div>
                      )}
                    </Card.Body>
                  </Card>

                </Col>

                {/* ── RIGHT COLUMN — Summary ── */}
                <Col xs={12} xl={5}>
                  <Card style={{ ...st.card, position:"sticky", top:80 }}>
                    <Card.Header style={st.cardHeader}>Referral Summary</Card.Header>
                    <Card.Body style={st.cardBody}>

                      {/* Source hospital */}
                      <div style={st.summaryRow}>
                        <span style={st.summaryLabel}>From</span>
                        <span style={st.summaryValue}>
                          {sourceHospital?.name || "—"}
                        </span>
                      </div>

                      {/* Destination */}
                      <div style={st.summaryRow}>
                        <span style={st.summaryLabel}>To</span>
                        <span style={st.summaryValue}>
                          {manualMode
                            ? HOSPITALS.find((h) => h.id === Number(manualHospital))?.name || "—"
                            : selectedHospital?.name || "Not selected"
                          }
                        </span>
                      </div>

                      {/* AI match score */}
                      {!manualMode && selectedHospital && ranked.length > 0 && (
                        <div style={st.summaryRow}>
                          <span style={st.summaryLabel}>AI Match Score</span>
                          <span style={{
                            ...st.summaryValue,
                            color: scoreColor(ranked.find((r) => r.hospital.id === selectedHospital.id)?.score || 0),
                            fontWeight: 700,
                          }}>
                            {ranked.find((r) => r.hospital.id === selectedHospital.id)?.score || 0}%
                          </span>
                        </div>
                      )}

                      {/* Override status */}
                      {isOverride && (
                        <div style={st.summaryRow}>
                          <span style={st.summaryLabel}>Override</span>
                          <span style={{ fontSize:"0.78rem", color:"#d97706", fontWeight:600 }}>
                            ⚠️ {overrideReason ? "Confirmed" : "Required on submit"}
                          </span>
                        </div>
                      )}

                      {/* Criticality */}
                      <div style={st.summaryRow}>
                        <span style={st.summaryLabel}>Criticality</span>
                        <span style={{ ...st.summaryValue, color: scoreColor(severity), fontWeight:700 }}>
                          {severity}%
                        </span>
                      </div>

                      {/* Priority */}
                      <div style={st.summaryRow}>
                        <span style={st.summaryLabel}>Priority</span>
                        <span style={st.summaryValue}>{watch("priority")}</span>
                      </div>

                      {/* Doctor */}
                      <div style={st.summaryRow}>
                        <span style={st.summaryLabel}>Doctor</span>
                        <span style={st.summaryValue}>{user?.name}</span>
                      </div>

                      <hr style={{ borderColor:"#e5e7eb", margin:"16px 0" }}/>

                      {/* Show which hospital is selected or prompt */}
                      {!manualMode && !selectedHospital && hasRanked && (
                        <div style={{ backgroundColor:"#fef9c3", border:"1px solid #fde68a", borderRadius:8, padding:"8px 12px", marginBottom:10, fontSize:"0.8rem", color:"#92400e", textAlign:"center" }}>
                          ⚠️ Please click <strong>Select</strong> on a hospital above
                        </div>
                      )}
                      {!hasRanked && !manualMode && (
                        <div style={{ backgroundColor:"#eaf0fb", border:"1px solid #bfdbfe", borderRadius:8, padding:"8px 12px", marginBottom:10, fontSize:"0.8rem", color:"#1e40af", textAlign:"center" }}>
                          💡 Click <strong>Get Recommendations</strong> to find the best hospital
                        </div>
                      )}

                      <Button type="submit" style={{
                        ...st.submitBtn,
                        opacity: (!selectedHospital && !manualHospital) ? 0.6 : 1,
                      }}
                        disabled={loading} className="w-100 d-flex align-items-center justify-content-center gap-2">
                        {loading
                          ? <><Spinner as="span" animation="border" size="sm"/> Submitting...</>
                          : <><FiSend size={15}/> Submit Referral</>
                        }
                      </Button>

                      <Button variant="outline-secondary" className="w-100 mt-2"
                        style={st.cancelBtn} onClick={() => navigate("/referrals")} disabled={loading}>
                        Cancel
                      </Button>

                      <p style={st.note}>
                        Referral will be auto-accepted if destination hospital has sufficient capacity.
                        Otherwise it will go to the Hospital Admin for manual review.
                      </p>
                    </Card.Body>
                  </Card>
                </Col>

              </Row>
            </Form>

          </Container>
        </main>
      </div>

      {/* Override modal */}
      <OverrideModal
        show={showOverride}
        onConfirm={handleOverrideConfirm}
        onCancel={() => { setShowOverride(false); setPendingSubmit(null); }}
        topHospital={topRec}
        chosenHospital={selectedHospital}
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
  pageHeader:     { marginBottom:24, paddingBottom:16, borderBottom:"1px solid #e5e7eb" },
  pageTitle:      { fontSize:"1.4rem", fontWeight:700, color:"#1f2937", marginBottom:2 },
  pageSubtitle:   { fontSize:"0.87rem", color:"#6b7280", margin:0 },
  backBtn:        { fontSize:"0.82rem", borderRadius:7, borderColor:"#e5e7eb", color:"#6b7280" },
  card:           { border:"1px solid #e5e7eb", borderRadius:12, boxShadow:"0 1px 4px rgba(0,0,0,0.06)", backgroundColor:"#fff" },
  cardHeader:     { backgroundColor:"#f8fafc", borderBottom:"1px solid #e5e7eb", fontSize:"0.88rem", fontWeight:600, color:"#374151", padding:"12px 18px", borderRadius:"12px 12px 0 0", display:"flex", alignItems:"center" },
  cardBody:       { padding:"20px 22px" },
  label:          { fontSize:"0.78rem", fontWeight:600, color:"#374151", textTransform:"uppercase", letterSpacing:"0.04em", marginBottom:6, display:"block" },
  req:            { color:"#dc2626" },
  input:          { fontSize:"0.9rem", borderColor:"#e5e7eb", borderRadius:8, height:42 },
  hint:           { fontSize:"0.73rem", color:"#9ca3af", marginTop:5, marginBottom:0 },
  fieldErr:       { fontSize:"0.77rem", color:"#dc2626", marginTop:4, marginBottom:0, display:"flex", alignItems:"center", gap:4 },
  rankBtn:        { fontSize:"0.82rem", fontWeight:600, borderRadius:7, backgroundColor:"#2563a8", border:"none", color:"#fff", padding:"4px 14px" },
  emptyRank:      { backgroundColor:"#f8fafc", borderRadius:8, padding:"20px", border:"1px dashed #e5e7eb", textAlign:"center" },
  // Hospital recommendation card
  recCard:        { border:"1px solid #e5e7eb", borderRadius:10, boxShadow:"0 1px 3px rgba(0,0,0,0.05)", transition:"all 0.2s" },
  rankWrap:       { display:"flex", flexDirection:"column", alignItems:"center", marginBottom:4 },
  rankNum:        { fontSize:"0.72rem", fontWeight:700, color:"#9ca3af" },
  scoreCircle:    { width:56, height:56, borderRadius:"50%", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center" },
  scoreNum:       { fontSize:"1rem", fontWeight:800, lineHeight:1 },
  scoreLabel:     { fontSize:"0.6rem", fontWeight:600, textTransform:"uppercase", letterSpacing:"0.05em" },
  hospName:       { fontSize:"0.92rem", fontWeight:700, color:"#1f2937", margin:0 },
  topBadge:       { fontSize:"0.68rem", fontWeight:700, backgroundColor:"#fef3e2", color:"#d97706", padding:"2px 8px", borderRadius:20, border:"1px solid #fde68a" },
  hospMeta:       { fontSize:"0.78rem", color:"#9ca3af", margin:"3px 0 6px", display:"flex", alignItems:"center", gap:4, flexWrap:"wrap" },
  metaSep:        { margin:"0 4px" },
  quickStats:     { display:"flex", flexWrap:"wrap", gap:10, marginBottom:6 },
  quickStat:      { fontSize:"0.78rem", color:"#374151", display:"flex", alignItems:"center" },
  expandBtn:      { background:"none", border:"none", fontSize:"0.73rem", color:"#2563a8", cursor:"pointer", padding:0, marginTop:2 },
  breakdownWrap:  { marginTop:10, padding:"10px 12px", backgroundColor:"#f8fafc", borderRadius:8, border:"1px solid #e5e7eb" },
  breakdownRow:   { display:"flex", alignItems:"center", gap:8, marginBottom:6 },
  breakdownLabel: { fontSize:"0.73rem", color:"#6b7280", width:90, flexShrink:0 },
  breakdownBarWrap:{ flex:1, height:6, backgroundColor:"#e5e7eb", borderRadius:10, overflow:"hidden" },
  breakdownBar:   { height:"100%", borderRadius:10, transition:"width 0.3s" },
  breakdownPct:   { fontSize:"0.73rem", fontWeight:700, width:36, textAlign:"right" },
  selectBtn:      { fontSize:"0.8rem", fontWeight:600, borderRadius:7, padding:"4px 14px", transition:"all 0.15s" },
  manualToggle:   { marginTop:12, textAlign:"center" },
  manualToggleBtn:{ background:"none", border:"none", fontSize:"0.8rem", color:"#2563a8", cursor:"pointer", textDecoration:"underline" },
  overrideBanner: { display:"flex", alignItems:"flex-start", backgroundColor:"#fffbeb", border:"1px solid #fde68a", borderRadius:8, padding:"10px 14px" },
  overrideTitle:  { fontSize:"0.87rem", fontWeight:700, margin:"0 0 3px" },
  overrideText:   { fontSize:"0.82rem", color:"#6b7280", margin:0, lineHeight:1.5 },
  // Summary
  summaryRow:     { display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12, flexWrap:"wrap", gap:4 },
  summaryLabel:   { fontSize:"0.78rem", fontWeight:600, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.04em" },
  summaryValue:   { fontSize:"0.85rem", color:"#1f2937", fontWeight:500, textAlign:"right", maxWidth:180 },
  submitBtn:      { height:46, fontSize:"0.93rem", fontWeight:600, borderRadius:8, backgroundColor:"#2563a8", border:"none" },
  cancelBtn:      { height:40, fontSize:"0.85rem", borderRadius:8, borderColor:"#e5e7eb", color:"#6b7280" },
  note:           { fontSize:"0.72rem", color:"#9ca3af", textAlign:"center", marginTop:12, marginBottom:0, lineHeight:1.5 },
  // Modal
  modalHeader:    { borderBottom:"1px solid #e5e7eb", padding:"16px 24px" },
  modalTitle:     { fontSize:"1rem", fontWeight:600, color:"#1f2937", display:"flex", alignItems:"center" },
  modalFooter:    { borderTop:"1px solid #e5e7eb", padding:"12px 20px", display:"flex", justifyContent:"flex-end", gap:8 },
  confirmOverrideBtn: { height:40, fontSize:"0.9rem", fontWeight:600, borderRadius:8, backgroundColor:"#d97706", border:"none", padding:"0 20px" },
  auditNote:      { fontSize:"0.75rem", color:"#9ca3af", marginTop:14, marginBottom:0, display:"flex", alignItems:"center", lineHeight:1.5 },
};

export default ReferralNew;
