/**
 * SMSModule.jsx — /sms
 * ----------------------
 * Africa's Talking SMS integration hub for AfyaLink AI.
 *
 * Features:
 *  1. Stats cards (Sent, Delivered, Failed, Pending) with trends
 *  2. SMS logs table with search + filters
 *  3. Send SMS modal with templates + character count
 *  4. Automated notification templates management
 *  5. Simulated Africa's Talking API calls
 *
 * API INTEGRATION NOTES:
 *  - POST /api/sms/send/           → send single SMS via Africa's Talking
 *  - GET  /api/sms/logs/           → fetch SMS history
 *  - GET  /api/sms/templates/      → fetch templates
 *  - PATCH /api/sms/templates/:id/ → update template
 *
 * Africa's Talking credentials stored in .env:
 *  VITE_AT_API_KEY=your_key
 *  VITE_AT_USERNAME=your_username
 */

import React, { useState, useMemo } from "react";
import {
  Container, Row, Col, Card, Button, Table,
  Badge, Modal, Form, InputGroup, Spinner, Tab, Tabs
} from "react-bootstrap";
import {
  FiSend, FiRefreshCw, FiSearch, FiEye,
  FiMessageSquare, FiAlertCircle, FiDroplet,
  FiCalendar, FiActivity, FiEdit2, FiRotateCcw,
  FiCheckCircle, FiX, FiPhone, FiTrendingUp,
  FiTrendingDown, FiMinus, FiClock
} from "react-icons/fi";
import { toast } from "react-toastify";
import AppNavbar from "../components/common/Navbar";
import Sidebar   from "../components/common/Sidebar";

// ─────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────
const SMS_TYPES   = ["Referral", "Emergency", "Blood", "Appointment", "General"];
const SMS_STATUSES = ["Delivered", "Failed", "Pending"];
const MAX_CHARS   = 160;

// ─────────────────────────────────────────
// DEFAULT TEMPLATES
// ─────────────────────────────────────────
const DEFAULT_TEMPLATES = [
  {
    id: "TPL-001",
    name: "Referral Created",
    type: "Referral",
    icon: "🚑",
    content: "🚑 REFERRAL: Patient {name} referred from {source} to {destination}. Severity: {severity}%. Please prepare for arrival.",
    variables: ["{name}", "{source}", "{destination}", "{severity}"],
  },
  {
    id: "TPL-002",
    name: "Referral Accepted",
    type: "Referral",
    icon: "✅",
    content: "✅ REFERRAL ACCEPTED: Patient {name} en route to {destination}. ETA: {eta} minutes. Ref: {ref_id}.",
    variables: ["{name}", "{destination}", "{eta}", "{ref_id}"],
  },
  {
    id: "TPL-003",
    name: "Emergency Alert",
    type: "Emergency",
    icon: "🚨",
    content: "🚨 EMERGENCY: Critical patient at {location}. Blood group: {blood_group}. Immediate attention required. AfyaLink AI.",
    variables: ["{location}", "{blood_group}"],
  },
  {
    id: "TPL-004",
    name: "Blood Shortage Alert",
    type: "Blood",
    icon: "🩸",
    content: "🩸 BLOOD SHORTAGE: {blood_group} urgently needed at {hospital}. Current units: {units}. Please donate or transfer. AfyaLink AI.",
    variables: ["{blood_group}", "{hospital}", "{units}"],
  },
  {
    id: "TPL-005",
    name: "Appointment Reminder",
    type: "Appointment",
    icon: "📅",
    content: "📅 REMINDER: Dear {name}, your appointment at {hospital} is tomorrow at {time}. Please arrive 15 min early. AfyaLink AI.",
    variables: ["{name}", "{hospital}", "{time}"],
  },
  {
    id: "TPL-006",
    name: "Referral Rejected",
    type: "Referral",
    icon: "❌",
    content: "❌ REFERRAL UPDATE: Referral {ref_id} for patient {name} was declined. Reason: {reason}. Please seek alternative. AfyaLink AI.",
    variables: ["{ref_id}", "{name}", "{reason}"],
  },
];

// ─────────────────────────────────────────
// MOCK SMS LOGS
// API INTEGRATION: replace with GET /api/sms/logs/
// ─────────────────────────────────────────
const MOCK_LOGS = [
  { id: "SMS-001", recipient: "+254712345678", message: "🚑 REFERRAL: Patient James Mwangi referred from Ruiru SCH to KNH. Severity: 85%. Please prepare for arrival.", type: "Referral",    status: "Delivered", sentAt: "2026-06-24T08:32:00Z" },
  { id: "SMS-002", recipient: "+254723456789", message: "✅ REFERRAL ACCEPTED: Patient Amina Ochieng en route to Aga Khan. ETA: 22 minutes. Ref: REF-002.", type: "Referral",    status: "Delivered", sentAt: "2026-06-24T09:17:00Z" },
  { id: "SMS-003", recipient: "+254700111222", message: "🚨 EMERGENCY: Critical patient at Thika Level 5. Blood group: O+. Immediate attention required. AfyaLink AI.", type: "Emergency",   status: "Delivered", sentAt: "2026-06-24T07:05:00Z" },
  { id: "SMS-004", recipient: "+254711333444", message: "🩸 BLOOD SHORTAGE: O- urgently needed at Limuru Sub-County Hospital. Current units: 0. Please donate or transfer.", type: "Blood",       status: "Failed",    sentAt: "2026-06-24T06:50:00Z" },
  { id: "SMS-005", recipient: "+254734567890", message: "📅 REMINDER: Dear Peter Kamau, your appointment at Nairobi Hospital is tomorrow at 10:00 AM. Please arrive 15 min early.", type: "Appointment", status: "Delivered", sentAt: "2026-06-23T18:00:00Z" },
  { id: "SMS-006", recipient: "+254745678901", message: "🚑 REFERRAL: Patient Grace Njeri referred from Thika L5 to KNH. Severity: 95%. Please prepare for arrival.", type: "Referral",    status: "Delivered", sentAt: "2026-06-24T07:02:00Z" },
  { id: "SMS-007", recipient: "+254756789012", message: "🩸 BLOOD SHORTAGE: A- urgently needed at MP Shah Hospital. Current units: 2. Please donate or transfer.", type: "Blood",       status: "Pending",   sentAt: "2026-06-24T11:00:00Z" },
  { id: "SMS-008", recipient: "+254767890123", message: "✅ REFERRAL ACCEPTED: Patient Fatuma Hassan en route to Gertrude's. ETA: 18 minutes. Ref: REF-006.", type: "Referral",    status: "Delivered", sentAt: "2026-06-24T10:05:00Z" },
  { id: "SMS-009", recipient: "+254778901234", message: "📅 REMINDER: Dear David Kipchoge, your appointment at Karen Hospital is tomorrow at 02:00 PM. Please arrive 15 min early.", type: "Appointment", status: "Failed",    sentAt: "2026-06-23T16:00:00Z" },
  { id: "SMS-010", recipient: "+254789012345", message: "🚨 EMERGENCY: Critical patient at Ruiru Sub-County. Blood group: B+. Immediate attention required. AfyaLink AI.", type: "Emergency",   status: "Delivered", sentAt: "2026-06-24T11:32:00Z" },
  { id: "SMS-011", recipient: "+254700999888", message: "🚑 REFERRAL: Patient Samuel Otieno referred from Ruiru SCH to MP Shah. Severity: 70%. Please prepare.", type: "Referral",    status: "Pending",   sentAt: "2026-06-24T11:45:00Z" },
  { id: "SMS-012", recipient: "+254711777666", message: "🩸 BLOOD SHORTAGE: AB- urgently needed at Gatundu SCH. Current units: 0. Please donate or transfer.", type: "Blood",       status: "Delivered", sentAt: "2026-06-24T09:30:00Z" },
];

// ─────────────────────────────────────────
// SIMULATED AFRICA'S TALKING API CALL
// API INTEGRATION: replace with real fetch to
// https://api.africastalking.com/version1/messaging
// using API key from import.meta.env.VITE_AT_API_KEY
// ─────────────────────────────────────────
const simulateSendSMS = async (phone, message) => {
  await new Promise((r) => setTimeout(r, 1600));
  // Simulate 90% success rate
  if (Math.random() < 0.9) {
    return {
      success: true,
      messageId: `AT-${Date.now()}`,
      status: "Delivered",
      cost: "KES 1.00",
    };
  }
  throw new Error("Network error — message not delivered.");
};

// ─────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────
const timeAgo = (iso) => {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};

const formatTime = (iso) =>
  new Date(iso).toLocaleString("en-KE", {
    day: "2-digit", month: "short",
    hour: "2-digit", minute: "2-digit",
  });

const truncate = (str, n = 60) =>
  str.length > n ? str.slice(0, n) + "…" : str;

// ─────────────────────────────────────────
// SUB-COMPONENTS
// ─────────────────────────────────────────

/** Status badge */
const StatusBadge = ({ status }) => {
  const map = { Delivered: "success", Failed: "danger", Pending: "warning" };
  return (
    <Badge bg={map[status] || "secondary"} style={{ fontSize: "0.73rem", padding: "3px 9px" }}>
      {status}
    </Badge>
  );
};

/** Type badge */
const TypeBadge = ({ type }) => {
  const map = {
    Referral:    { bg: "#eaf0fb", color: "#2563a8" },
    Emergency:   { bg: "#fef2f2", color: "#dc2626" },
    Blood:       { bg: "#fef2f2", color: "#b91c1c" },
    Appointment: { bg: "#f0fdf4", color: "#16a34a" },
    General:     { bg: "#f3f4f6", color: "#6b7280" },
  };
  const s = map[type] || map.General;
  return (
    <span style={{
      backgroundColor: s.bg, color: s.color,
      fontSize: "0.72rem", fontWeight: 600,
      padding: "2px 9px", borderRadius: 20,
      border: `1px solid ${s.color}33`,
    }}>{type}</span>
  );
};

/** Trend indicator */
const Trend = ({ value }) => {
  if (value === 0) return <span style={st.trendNeutral}><FiMinus size={11} /> 0%</span>;
  if (value > 0)   return <span style={st.trendUp}><FiTrendingUp size={11} /> +{value}%</span>;
  return               <span style={st.trendDown}><FiTrendingDown size={11} /> {value}%</span>;
};

/** Stat card */
const StatCard = ({ icon, label, value, trend, color, bg }) => (
  <Card style={{ ...st.statCard, borderTop: `3px solid ${color}` }}>
    <Card.Body style={st.statBody}>
      <div style={{ ...st.statIcon, color, backgroundColor: bg }}>{icon}</div>
      <div>
        <p style={st.statLabel}>{label}</p>
        <p style={{ ...st.statValue, color }}>{value}</p>
        <Trend value={trend} />
      </div>
    </Card.Body>
  </Card>
);

// ─────────────────────────────────────────
// SEND SMS MODAL
// ─────────────────────────────────────────
const SendSMSModal = ({ show, onClose, onSent, templates }) => {
  const [phone,    setPhone]    = useState("");
  const [message,  setMessage]  = useState("");
  const [template, setTemplate] = useState("");
  const [loading,  setLoading]  = useState(false);
  const [phoneErr, setPhoneErr] = useState("");

  const charsLeft = MAX_CHARS - message.length;

  const handleTemplateChange = (tplId) => {
    setTemplate(tplId);
    if (tplId) {
      const tpl = templates.find((t) => t.id === tplId);
      if (tpl) setMessage(tpl.content);
    } else {
      setMessage("");
    }
  };

  const validatePhone = (val) => {
    const re = /^(\+254|0)[17]\d{8}$/;
    if (!val) return "Phone number is required.";
    if (!re.test(val)) return "Enter a valid Kenyan number e.g. +254712345678";
    return "";
  };

  const handleSend = async () => {
    const err = validatePhone(phone);
    if (err) { setPhoneErr(err); return; }
    if (!message.trim()) { toast.error("Message cannot be empty."); return; }
    if (message.length > MAX_CHARS) { toast.error(`Message exceeds ${MAX_CHARS} characters.`); return; }

    setLoading(true);
    try {
      const result = await simulateSendSMS(phone, message);
      toast.success(`SMS sent! ID: ${result.messageId} · Cost: ${result.cost}`);
      onSent({ phone, message, template });
      onClose();
      // Reset
      setPhone(""); setMessage(""); setTemplate("");
    } catch (err) {
      toast.error(err.message || "Failed to send SMS.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal show={show} onHide={onClose} centered size="md">
      <Modal.Header closeButton style={st.modalHeader}>
        <Modal.Title style={st.modalTitle}>
          <FiSend size={15} style={{ marginRight: 8 }} /> Send SMS
        </Modal.Title>
      </Modal.Header>

      <Modal.Body style={{ padding: 24 }}>
        {/* Template picker */}
        <Form.Group className="mb-3">
          <Form.Label style={st.label}>Message Template (optional)</Form.Label>
          <Form.Select
            style={st.input}
            value={template}
            onChange={(e) => handleTemplateChange(e.target.value)}
          >
            <option value="">— Select a template or type manually —</option>
            {templates.map((t) => (
              <option key={t.id} value={t.id}>{t.icon} {t.name}</option>
            ))}
          </Form.Select>
          {template && (
            <p style={st.templateHint}>
              Variables in {"{ }"} will need to be replaced with actual values before sending.
            </p>
          )}
        </Form.Group>

        {/* Phone number */}
        <Form.Group className="mb-3">
          <Form.Label style={st.label}>
            Recipient Phone <span style={{ color: "#dc2626" }}>*</span>
          </Form.Label>
          <InputGroup>
            <InputGroup.Text style={st.inputAddon}><FiPhone size={14} /></InputGroup.Text>
            <Form.Control
              style={{ ...st.input, borderLeft: "none" }}
              placeholder="+254712345678"
              value={phone}
              onChange={(e) => { setPhone(e.target.value); setPhoneErr(""); }}
              isInvalid={!!phoneErr}
            />
          </InputGroup>
          {phoneErr && (
            <p style={st.fieldError}><FiAlertCircle size={11} /> {phoneErr}</p>
          )}
        </Form.Group>

        {/* Message */}
        <Form.Group>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <Form.Label style={{ ...st.label, marginBottom: 0 }}>
              Message <span style={{ color: "#dc2626" }}>*</span>
            </Form.Label>
            <span style={{ fontSize: "0.75rem", color: charsLeft < 20 ? "#dc2626" : "#9ca3af", fontWeight: 600 }}>
              {charsLeft} chars left
            </span>
          </div>
          <Form.Control
            as="textarea"
            rows={5}
            style={{ ...st.input, height: "auto", resize: "vertical", fontSize: "0.88rem" }}
            placeholder="Type your message here..."
            value={message}
            maxLength={MAX_CHARS}
            onChange={(e) => setMessage(e.target.value)}
          />
          {message.length >= MAX_CHARS && (
            <p style={st.fieldError}><FiAlertCircle size={11} /> Maximum 160 characters reached (1 SMS unit).</p>
          )}
        </Form.Group>

        {/* Africa's Talking info */}
        <div style={st.atInfo}>
          <span style={st.atBadge}>via Africa's Talking</span>
          <span style={st.atNote}>Estimated cost: KES 1.00 per SMS</span>
        </div>
      </Modal.Body>

      <Modal.Footer style={st.modalFooter}>
        <Button variant="outline-secondary" style={st.cancelBtn} onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button style={st.sendBtn} onClick={handleSend} disabled={loading}
          className="d-flex align-items-center gap-2">
          {loading
            ? <><Spinner as="span" animation="border" size="sm" /> Sending...</>
            : <><FiSend size={14} /> Send SMS</>
          }
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

// ─────────────────────────────────────────
// SMS DETAIL MODAL
// ─────────────────────────────────────────
const SMSDetailModal = ({ sms, onClose }) => (
  <Modal show={!!sms} onHide={onClose} centered>
    <Modal.Header closeButton style={st.modalHeader}>
      <Modal.Title style={st.modalTitle}>
        <FiMessageSquare size={15} style={{ marginRight: 8 }} /> SMS Details
      </Modal.Title>
    </Modal.Header>
    <Modal.Body style={{ padding: 24 }}>
      {sms && (
        <>
          <div style={st.detailRow}>
            <span style={st.detailLabel}>Message ID</span>
            <span style={{ ...st.detailValue, fontFamily: "monospace", color: "#2563a8" }}>{sms.id}</span>
          </div>
          <div style={st.detailRow}>
            <span style={st.detailLabel}>Recipient</span>
            <span style={st.detailValue}>{sms.recipient}</span>
          </div>
          <div style={st.detailRow}>
            <span style={st.detailLabel}>Type</span>
            <TypeBadge type={sms.type} />
          </div>
          <div style={st.detailRow}>
            <span style={st.detailLabel}>Status</span>
            <StatusBadge status={sms.status} />
          </div>
          <div style={st.detailRow}>
            <span style={st.detailLabel}>Sent At</span>
            <span style={st.detailValue}>{formatTime(sms.sentAt)}</span>
          </div>
          <div style={{ marginTop: 16 }}>
            <p style={st.detailLabel}>Full Message</p>
            <div style={st.messagebox}>{sms.message}</div>
          </div>
        </>
      )}
    </Modal.Body>
    <Modal.Footer style={st.modalFooter}>
      <Button variant="outline-secondary" style={st.cancelBtn} onClick={onClose}>Close</Button>
    </Modal.Footer>
  </Modal>
);

// ─────────────────────────────────────────
// TEMPLATE EDITOR
// ─────────────────────────────────────────
const TemplateEditor = ({ templates, onUpdate }) => {
  const [editing,    setEditing]    = useState(null); // template id being edited
  const [editContent,setEditContent]= useState("");

  const startEdit = (tpl) => {
    setEditing(tpl.id);
    setEditContent(tpl.content);
  };

  const saveEdit = (tpl) => {
    onUpdate(tpl.id, editContent);
    setEditing(null);
    toast.success(`Template "${tpl.name}" updated.`);
  };

  const resetDefault = (tpl) => {
    const def = DEFAULT_TEMPLATES.find((d) => d.id === tpl.id);
    if (def) {
      onUpdate(tpl.id, def.content);
      toast.info(`Template "${tpl.name}" reset to default.`);
    }
    if (editing === tpl.id) setEditing(null);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {templates.map((tpl) => (
        <Card key={tpl.id} style={st.tplCard}>
          <Card.Body style={{ padding: "16px 18px" }}>
            <div style={st.tplHeader}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={st.tplEmoji}>{tpl.icon}</span>
                <div>
                  <p style={st.tplName}>{tpl.name}</p>
                  <TypeBadge type={tpl.type} />
                </div>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <Button variant="outline-primary" size="sm" style={st.tplBtn}
                  onClick={() => editing === tpl.id ? saveEdit(tpl) : startEdit(tpl)}>
                  {editing === tpl.id
                    ? <><FiCheckCircle size={12} /> Save</>
                    : <><FiEdit2 size={12} /> Edit</>
                  }
                </Button>
                <Button variant="outline-secondary" size="sm" style={st.tplBtn}
                  onClick={() => resetDefault(tpl)}>
                  <FiRotateCcw size={12} /> Reset
                </Button>
                {editing === tpl.id && (
                  <Button variant="outline-danger" size="sm" style={st.tplBtn}
                    onClick={() => setEditing(null)}>
                    <FiX size={12} />
                  </Button>
                )}
              </div>
            </div>

            {editing === tpl.id ? (
              <>
                <Form.Control
                  as="textarea"
                  rows={3}
                  style={{ ...st.input, marginTop: 12, fontSize: "0.85rem", height: "auto", resize: "vertical" }}
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                />
                <p style={st.tplVars}>
                  Variables: {tpl.variables.join(", ")}
                </p>
              </>
            ) : (
              <>
                <p style={st.tplContent}>{tpl.content}</p>
                <p style={st.tplVars}>Variables: {tpl.variables.join(", ")}</p>
              </>
            )}
          </Card.Body>
        </Card>
      ))}
    </div>
  );
};

// ─────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────
const SMSModule = () => {
  const [logs,         setLogs]         = useState(MOCK_LOGS);
  const [templates,    setTemplates]    = useState(DEFAULT_TEMPLATES);
  const [showSendModal,setShowSendModal]= useState(false);
  const [selectedSMS,  setSelectedSMS]  = useState(null);
  const [filterStatus, setFilterStatus] = useState("");
  const [filterType,   setFilterType]   = useState("");
  const [search,       setSearch]       = useState("");
  const [refreshing,   setRefreshing]   = useState(false);

  // Stats
  const stats = useMemo(() => ({
    total:     logs.length,
    delivered: logs.filter((l) => l.status === "Delivered").length,
    failed:    logs.filter((l) => l.status === "Failed").length,
    pending:   logs.filter((l) => l.status === "Pending").length,
  }), [logs]);

  // Filtered logs
  const filteredLogs = useMemo(() => logs.filter((l) => {
    const matchStatus = !filterStatus || l.status === filterStatus;
    const matchType   = !filterType   || l.type   === filterType;
    const matchSearch = !search ||
      l.recipient.includes(search) ||
      l.message.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchType && matchSearch;
  }), [logs, filterStatus, filterType, search]);

  // Simulate refresh
  const handleRefresh = async () => {
    setRefreshing(true);
    await new Promise((r) => setTimeout(r, 1200));
    setRefreshing(false);
    toast.success("SMS logs refreshed.");
  };

  // Add new sent SMS to logs
  const handleSent = ({ phone, message, template: tplId }) => {
    const tpl = templates.find((t) => t.id === tplId);
    const newLog = {
      id:        `SMS-${String(logs.length + 1).padStart(3, "0")}`,
      recipient:  phone,
      message,
      type:      tpl?.type || "General",
      status:    "Delivered",
      sentAt:    new Date().toISOString(),
    };
    setLogs((prev) => [newLog, ...prev]);
  };

  // Update template content
  const handleTemplateUpdate = (id, content) => {
    setTemplates((prev) => prev.map((t) => t.id === id ? { ...t, content } : t));
  };

  return (
    <div style={st.appWrapper}>
      <AppNavbar />
      <div style={st.bodyWrapper}>
        <Sidebar />
        <main style={st.mainContent}>
          <Container fluid>

            {/* ── PAGE HEADER ── */}
            <div style={st.pageHeader}>
              <div>
                <h2 style={st.pageTitle}>SMS Notifications</h2>
                <p style={st.pageSubtitle}>
                  Africa's Talking integration — referral alerts, emergency notifications & reminders
                </p>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <Button
                  variant="outline-secondary"
                  style={st.refreshBtn}
                  onClick={handleRefresh}
                  disabled={refreshing}
                  className="d-flex align-items-center gap-2"
                >
                  {refreshing
                    ? <><Spinner as="span" animation="border" size="sm" /> Refreshing...</>
                    : <><FiRefreshCw size={14} /> Refresh Status</>
                  }
                </Button>
                <Button
                  style={st.sendBtnHeader}
                  onClick={() => setShowSendModal(true)}
                  className="d-flex align-items-center gap-2"
                >
                  <FiSend size={14} /> Send SMS
                </Button>
              </div>
            </div>

            {/* ── STAT CARDS ── */}
            <Row className="g-3 mb-4">
              <Col xs={6} md={3}>
                <StatCard icon={<FiMessageSquare size={18} />} label="Total Sent"  value={stats.total}     trend={+8}  color="#2563a8" bg="#eaf0fb" />
              </Col>
              <Col xs={6} md={3}>
                <StatCard icon={<FiCheckCircle size={18} />}   label="Delivered"   value={stats.delivered} trend={+5}  color="#16a34a" bg="#dcfce7" />
              </Col>
              <Col xs={6} md={3}>
                <StatCard icon={<FiX size={18} />}             label="Failed"      value={stats.failed}    trend={-12} color="#dc2626" bg="#fef2f2" />
              </Col>
              <Col xs={6} md={3}>
                <StatCard icon={<FiClock size={18} />}         label="Pending"     value={stats.pending}   trend={0}   color="#d97706" bg="#fef3e2" />
              </Col>
            </Row>

            {/* ── TABS: LOGS | TEMPLATES ── */}
            <Tabs defaultActiveKey="logs" style={st.tabs} className="mb-3">

              {/* ── SMS LOGS TAB ── */}
              <Tab eventKey="logs" title={<span style={st.tabLabel}><FiMessageSquare size={13} style={{ marginRight: 5 }} />SMS Logs</span>}>

                {/* Filters */}
                <Card style={st.filterCard} className="mb-3">
                  <Card.Body style={{ padding: "12px 16px" }}>
                    <Row className="g-2 align-items-center">
                      <Col xs={12} md={5}>
                        <InputGroup>
                          <InputGroup.Text style={st.searchAddon}><FiSearch size={14} /></InputGroup.Text>
                          <Form.Control
                            placeholder="Search phone or message..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            style={{ fontSize: "0.87rem", borderColor: "#e5e7eb", height: 38 }}
                          />
                        </InputGroup>
                      </Col>
                      <Col xs={6} md={3}>
                        <Form.Select style={st.filterSelect} value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                          <option value="">All Statuses</option>
                          {SMS_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </Form.Select>
                      </Col>
                      <Col xs={6} md={3}>
                        <Form.Select style={st.filterSelect} value={filterType} onChange={(e) => setFilterType(e.target.value)}>
                          <option value="">All Types</option>
                          {SMS_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                        </Form.Select>
                      </Col>
                      <Col xs={12} md={1} className="text-end">
                        <Button variant="outline-secondary" size="sm" style={st.clearBtn}
                          onClick={() => { setSearch(""); setFilterStatus(""); setFilterType(""); }}>
                          Clear
                        </Button>
                      </Col>
                    </Row>
                  </Card.Body>
                </Card>

                {/* Logs Table */}
                <Card style={st.tableCard}>
                  <Card.Header style={st.tableHeader}>
                    Showing <strong>{filteredLogs.length}</strong> of {logs.length} messages
                  </Card.Header>
                  <Card.Body style={{ padding: 0 }}>
                    <div style={{ overflowX: "auto" }}>
                      <Table hover style={st.table}>
                        <thead style={st.thead}>
                          <tr>
                            <th>ID</th>
                            <th>Recipient</th>
                            <th>Message Preview</th>
                            <th>Type</th>
                            <th>Status</th>
                            <th>Sent At</th>
                            <th>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredLogs.length === 0 ? (
                            <tr>
                              <td colSpan={7} style={st.emptyRow}>No messages match your filters.</td>
                            </tr>
                          ) : (
                            filteredLogs.map((log) => (
                              <tr key={log.id} style={st.trow}>
                                <td style={st.smsId}>{log.id}</td>
                                <td style={{ fontFamily: "monospace", fontSize: "0.83rem", color: "#374151" }}>{log.recipient}</td>
                                <td style={st.msgPreview}>{truncate(log.message, 55)}</td>
                                <td><TypeBadge type={log.type} /></td>
                                <td><StatusBadge status={log.status} /></td>
                                <td style={st.muted}>{timeAgo(log.sentAt)}</td>
                                <td>
                                  <Button
                                    variant="outline-secondary"
                                    size="sm"
                                    style={st.viewBtn}
                                    onClick={() => setSelectedSMS(log)}
                                    className="d-flex align-items-center gap-1"
                                  >
                                    <FiEye size={12} /> View
                                  </Button>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </Table>
                    </div>
                  </Card.Body>
                </Card>
              </Tab>

              {/* ── TEMPLATES TAB ── */}
              <Tab eventKey="templates" title={<span style={st.tabLabel}><FiEdit2 size={13} style={{ marginRight: 5 }} />Templates</span>}>
                <div style={{ marginBottom: 12 }}>
                  <p style={{ fontSize: "0.85rem", color: "#6b7280", margin: 0 }}>
                    Manage pre-built message templates. Variables in <code style={{ fontSize: "0.8rem" }}>{"{}"}</code> are replaced automatically by the system when triggered.
                  </p>
                </div>
                <TemplateEditor templates={templates} onUpdate={handleTemplateUpdate} />
              </Tab>

            </Tabs>

          </Container>
        </main>
      </div>

      {/* ── SEND SMS MODAL ── */}
      <SendSMSModal
        show={showSendModal}
        onClose={() => setShowSendModal(false)}
        onSent={handleSent}
        templates={templates}
      />

      {/* ── SMS DETAIL MODAL ── */}
      <SMSDetailModal
        sms={selectedSMS}
        onClose={() => setSelectedSMS(null)}
      />

    </div>
  );
};

// ─────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────
const st = {
  appWrapper:    { display: "flex", flexDirection: "column", minHeight: "100vh", backgroundColor: "#f0f4f8" },
  bodyWrapper:   { display: "flex", flex: 1 },
  mainContent:   { flex: 1, padding: "28px 24px", marginLeft: "240px", backgroundColor: "#f0f4f8" },
  pageHeader:    { display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 24, paddingBottom: 16, borderBottom: "1px solid #e5e7eb" },
  pageTitle:     { fontSize: "1.4rem", fontWeight: 700, color: "#1f2937", marginBottom: 2 },
  pageSubtitle:  { fontSize: "0.87rem", color: "#6b7280", margin: 0 },
  refreshBtn:    { fontSize: "0.85rem", borderRadius: 8, borderColor: "#e5e7eb", color: "#6b7280", height: 38, padding: "0 14px" },
  sendBtnHeader: { height: 38, fontSize: "0.88rem", fontWeight: 600, borderRadius: 8, backgroundColor: "#2563a8", border: "none", padding: "0 16px" },
  // Stats
  statCard:      { border: "1px solid #e5e7eb", borderRadius: 10, boxShadow: "0 1px 4px rgba(0,0,0,0.06)", backgroundColor: "#fff" },
  statBody:      { display: "flex", alignItems: "center", gap: 14, padding: "16px 18px" },
  statIcon:      { width: 42, height: 42, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  statLabel:     { fontSize: "0.74rem", color: "#6b7280", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em", margin: 0 },
  statValue:     { fontSize: "1.4rem", fontWeight: 700, margin: "2px 0 2px", lineHeight: 1.1 },
  trendUp:       { fontSize: "0.73rem", fontWeight: 600, color: "#16a34a", display: "flex", alignItems: "center", gap: 3 },
  trendDown:     { fontSize: "0.73rem", fontWeight: 600, color: "#dc2626", display: "flex", alignItems: "center", gap: 3 },
  trendNeutral:  { fontSize: "0.73rem", fontWeight: 600, color: "#9ca3af", display: "flex", alignItems: "center", gap: 3 },
  // Tabs
  tabs:          { borderBottom: "2px solid #e5e7eb", marginBottom: 0 },
  tabLabel:      { fontSize: "0.85rem", fontWeight: 500, display: "flex", alignItems: "center" },
  // Filters
  filterCard:    { border: "1px solid #e5e7eb", borderRadius: 10, boxShadow: "0 1px 4px rgba(0,0,0,0.05)", backgroundColor: "#fff" },
  searchAddon:   { backgroundColor: "#f8fafc", borderColor: "#e5e7eb", color: "#9ca3af" },
  filterSelect:  { fontSize: "0.87rem", borderColor: "#e5e7eb", height: 38, borderRadius: 7 },
  clearBtn:      { fontSize: "0.78rem", borderRadius: 7, borderColor: "#e5e7eb", color: "#6b7280" },
  // Table
  tableCard:     { border: "1px solid #e5e7eb", borderRadius: 10, boxShadow: "0 1px 4px rgba(0,0,0,0.05)", overflow: "hidden", backgroundColor: "#fff" },
  tableHeader:   { backgroundColor: "#f8fafc", borderBottom: "1px solid #e5e7eb", fontSize: "0.83rem", color: "#6b7280", padding: "10px 16px" },
  table:         { marginBottom: 0, fontSize: "0.85rem" },
  thead:         { backgroundColor: "#f8fafc", fontSize: "0.73rem", textTransform: "uppercase", letterSpacing: "0.04em", color: "#6b7280" },
  trow:          { verticalAlign: "middle" },
  smsId:         { fontFamily: "monospace", color: "#2563a8", fontWeight: 600, fontSize: "0.8rem" },
  msgPreview:    { color: "#4b5563", fontSize: "0.83rem", maxWidth: 260 },
  muted:         { color: "#9ca3af", fontSize: "0.82rem" },
  emptyRow:      { textAlign: "center", padding: "40px", color: "#9ca3af" },
  viewBtn:       { fontSize: "0.75rem", borderRadius: 6, padding: "3px 10px", borderColor: "#e5e7eb", color: "#6b7280" },
  // Modal
  modalHeader:   { borderBottom: "1px solid #e5e7eb", padding: "16px 24px" },
  modalTitle:    { fontSize: "1rem", fontWeight: 600, color: "#1f2937", display: "flex", alignItems: "center" },
  modalFooter:   { borderTop: "1px solid #e5e7eb", padding: "12px 20px", display: "flex", justifyContent: "flex-end", gap: 8 },
  label:         { fontSize: "0.78rem", fontWeight: 600, color: "#374151", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 6, display: "block" },
  input:         { fontSize: "0.9rem", borderColor: "#e5e7eb", borderRadius: 8, height: 42 },
  inputAddon:    { backgroundColor: "#f8fafc", borderColor: "#e5e7eb", color: "#9ca3af" },
  fieldError:    { fontSize: "0.76rem", color: "#dc2626", marginTop: 4, marginBottom: 0, display: "flex", alignItems: "center", gap: 4 },
  templateHint:  { fontSize: "0.75rem", color: "#d97706", marginTop: 5, marginBottom: 0 },
  atInfo:        { display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 12, padding: "8px 12px", backgroundColor: "#f8fafc", borderRadius: 8, border: "1px solid #e5e7eb" },
  atBadge:       { fontSize: "0.75rem", fontWeight: 700, color: "#0e9f8e", backgroundColor: "#e6f7f5", padding: "2px 10px", borderRadius: 20, border: "1px solid #0e9f8e44" },
  atNote:        { fontSize: "0.75rem", color: "#9ca3af" },
  cancelBtn:     { fontSize: "0.85rem", borderRadius: 8, borderColor: "#e5e7eb", color: "#6b7280" },
  sendBtn:       { height: 40, fontSize: "0.9rem", fontWeight: 600, borderRadius: 8, backgroundColor: "#2563a8", border: "none", padding: "0 20px" },
  // Detail modal
  detailRow:     { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: "1px solid #f3f4f6" },
  detailLabel:   { fontSize: "0.78rem", fontWeight: 600, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.04em" },
  detailValue:   { fontSize: "0.87rem", color: "#1f2937", fontWeight: 500 },
  messagebox:    { backgroundColor: "#f8fafc", border: "1px solid #e5e7eb", borderRadius: 8, padding: "12px 14px", fontSize: "0.87rem", color: "#374151", lineHeight: 1.7, marginTop: 6 },
  // Templates
  tplCard:       { border: "1px solid #e5e7eb", borderRadius: 10, boxShadow: "0 1px 3px rgba(0,0,0,0.05)", backgroundColor: "#fff" },
  tplHeader:     { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10, flexWrap: "wrap", gap: 8 },
  tplEmoji:      { fontSize: "1.4rem", lineHeight: 1 },
  tplName:       { fontSize: "0.92rem", fontWeight: 700, color: "#1f2937", margin: "0 0 4px" },
  tplContent:    { fontSize: "0.85rem", color: "#4b5563", lineHeight: 1.6, margin: "0 0 6px", backgroundColor: "#f8fafc", padding: "10px 12px", borderRadius: 7, border: "1px solid #f3f4f6" },
  tplVars:       { fontSize: "0.73rem", color: "#9ca3af", margin: 0 },
  tplBtn:        { fontSize: "0.75rem", borderRadius: 6, padding: "3px 10px", display: "flex", alignItems: "center", gap: 4 },
};

export default SMSModule;
