/**
 * Dashboard.jsx — AfyaLink AI Role-Based Dashboard
 * --------------------------------------------------
 * Updated per DeepSeek brief:
 *
 *  system_admin   → Total Referrals, Hospitals Online, Bed Occupancy, Critical Alerts
 *  hospital_admin → Active Referrals, Bed Availability, ICU Availability, Blood Inventory
 *  doctor         → My Active Referrals, Critical Cases, Bed Availability, Blood Inventory
 *  dispatcher     → Available Ambulances, Active Emergencies, Pending Dispatches, Avg Response Time
 *  staff          → Available Beds, Available ICU, Blood Units, Today's Admissions
 */

import React from "react";
import { Container, Row, Col, Card, Button, Badge, Table } from "react-bootstrap";
import {
  FiActivity, FiUsers, FiTruck, FiAlertCircle,
  FiDroplet, FiHeart, FiMapPin, FiBell,
  FiPlus, FiEye, FiSettings, FiBarChart2,
  FiClipboard, FiUserPlus, FiRefreshCw,
  FiShield, FiCheckCircle, FiClock
} from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Sidebar   from "../components/common/Sidebar";
import AppNavbar from "../components/common/Navbar";
import { HOSPITALS, MOCK_REFERRALS, MOCK_NOTIFICATIONS, MOCK_PATIENTS } from "../data/mockData";

// ─────────────────────────────────────────
// DATA AGGREGATIONS
// ─────────────────────────────────────────
const totalBeds      = HOSPITALS.reduce((a,h) => a + h.beds.total,     0);
const availBeds      = HOSPITALS.reduce((a,h) => a + h.beds.available, 0);
const totalICU       = HOSPITALS.reduce((a,h) => a + h.icu.total,      0);
const availICU       = HOSPITALS.reduce((a,h) => a + h.icu.available,  0);
const bedOccupancy   = Math.round(((totalBeds - availBeds) / totalBeds) * 100);
const activeRefs     = MOCK_REFERRALS.filter((r) => r.status === "Active").length;
const pendingRefs    = MOCK_REFERRALS.filter((r) => r.status === "Pending").length;
const criticalRefs   = MOCK_REFERRALS.filter((r) => r.severity >= 80).length;
const criticalHosps  = HOSPITALS.filter(
  (h) => (h.beds.available / h.beds.total) < 0.2 ||
          (h.icu.available  / h.icu.total)  < 0.2
).length;

const recentReferrals = [...MOCK_REFERRALS]
  .sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt))
  .slice(0, 5);

// ─────────────────────────────────────────
// SHARED SUB-COMPONENTS
// ─────────────────────────────────────────
const StatCard = ({ label, value, icon, color, bg, note }) => (
  <Card style={{ ...s.statCard, borderTop:`3px solid ${color}` }}>
    <Card.Body style={s.statCardBody}>
      <div style={{ ...s.statIcon, color, backgroundColor:bg }}>{icon}</div>
      <div>
        <p style={s.statLabel}>{label}</p>
        <p style={{ ...s.statValue, color }}>{value}</p>
        {note && <p style={s.statNote}>{note}</p>}
      </div>
    </Card.Body>
  </Card>
);

const QuickAction = ({ icon, label, variant="outline-primary", onClick }) => (
  <Button variant={variant} style={s.quickBtn} onClick={onClick}
    className="d-flex align-items-center gap-2">
    {icon} {label}
  </Button>
);

const StatusBadge = ({ status }) => {
  const map = {
    Active:"primary", Pending:"warning",
    Completed:"success", Rejected:"danger", "Auto-Accepted":"info"
  };
  return <Badge bg={map[status]||"secondary"} style={{ fontSize:"0.72rem" }}>{status}</Badge>;
};

const SeverityChip = ({ score }) => {
  const color = score>=80?"#dc2626":score>=60?"#d97706":score>=40?"#2563a8":"#16a34a";
  const bg    = score>=80?"#fef2f2":score>=60?"#fef3e2":score>=40?"#eaf0fb":"#dcfce7";
  return (
    <span style={{ backgroundColor:bg, color, fontSize:"0.72rem", fontWeight:700, padding:"2px 8px", borderRadius:20, border:`1px solid ${color}33` }}>
      {score}%
    </span>
  );
};

const RecentReferralsTable = ({ referrals }) => {
  const navigate = useNavigate();
  return (
    <Card style={s.card}>
      <Card.Header style={{ ...s.cardHeader, justifyContent:"space-between" }}>
        <span><FiActivity size={14} style={{marginRight:6}}/>Recent Referrals</span>
        <Button variant="link" size="sm"
          style={{ fontSize:"0.78rem", color:"#2563a8", padding:0 }}
          onClick={() => navigate("/referrals")}>
          View All <FiEye size={12} style={{marginLeft:3}}/>
        </Button>
      </Card.Header>
      <Card.Body style={{ padding:0 }}>
        <div style={{ overflowX:"auto" }}>
          <Table hover style={{ marginBottom:0, fontSize:"0.85rem" }}>
            <thead style={s.thead}>
              <tr>
                <th>ID</th><th>Patient</th><th>From → To</th>
                <th>Severity</th><th>Status</th>
              </tr>
            </thead>
            <tbody>
              {referrals.map((r) => (
                <tr key={r.id} style={{ verticalAlign:"middle", cursor:"pointer" }}
                  onClick={() => navigate(`/referrals/${r.id}`)}>
                  <td style={{ fontFamily:"monospace", color:"#2563a8", fontWeight:600, fontSize:"0.8rem" }}>{r.id}</td>
                  <td style={{ fontWeight:500 }}>{r.patientName}</td>
                  <td style={{ color:"#6b7280", fontSize:"0.82rem" }}>{r.sourceHospital} → {r.destHospital}</td>
                  <td><SeverityChip score={r.severity}/></td>
                  <td><StatusBadge status={r.status}/></td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      </Card.Body>
    </Card>
  );
};

const AlertFeed = ({ hospitalId }) => {
  const navigate  = useNavigate();
  const notifs    = hospitalId
    ? MOCK_NOTIFICATIONS.filter((n) => n.hospital_id === hospitalId || n.hospital_id === null)
    : MOCK_NOTIFICATIONS;
  const unread    = notifs.filter((n) => !n.read).slice(0, 4);
  return (
    <Card style={s.card}>
      <Card.Header style={{ ...s.cardHeader, justifyContent:"space-between" }}>
        <span><FiBell size={14} style={{marginRight:6}}/>Notifications</span>
        <Button variant="link" size="sm"
          style={{ fontSize:"0.78rem", color:"#2563a8", padding:0 }}
          onClick={() => navigate("/notifications")}>
          View All
        </Button>
      </Card.Header>
      <Card.Body style={{ padding:"12px 16px" }}>
        {unread.length === 0 ? (
          <p style={{ textAlign:"center", color:"#9ca3af", fontSize:"0.85rem", margin:0, padding:"20px 0" }}>
            No unread notifications
          </p>
        ) : (
          unread.map((n,i) => {
            const colors = { referral:"#2563a8", emergency:"#dc2626", blood:"#dc2626", system:"#6b7280" };
            return (
              <div key={n.id} style={{ ...s.alertItem, borderLeft:`3px solid ${colors[n.type]||"#6b7280"}` }}>
                <p style={s.alertMsg}>{n.title}</p>
                <p style={s.alertTime}>{n.message.slice(0,60)}...</p>
              </div>
            );
          })
        )}
      </Card.Body>
    </Card>
  );
};

// ─────────────────────────────────────────
// SYSTEM ADMIN DASHBOARD
// Stats: Total Referrals, Hospitals Online, Bed Occupancy (national), Critical Alerts
// ─────────────────────────────────────────
const SystemAdminDashboard = () => {
  const navigate = useNavigate();
  return (
    <>
      <div style={s.pageHeader}>
        <div>
          <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:2 }}>
            <h2 style={s.pageTitle}>System Dashboard</h2>
            <span style={s.systemBadge}><FiShield size={11} style={{marginRight:4}}/>National Level</span>
          </div>
          <p style={s.pageSubtitle}>Read-only national overview — all hospitals and referrals</p>
        </div>
      </div>

      <Row className="g-3 mb-4">
        <Col xs={12} sm={6} xl={3}>
          <StatCard label="Total Referrals"   value={MOCK_REFERRALS.length} icon={<FiActivity/>}    color="#2563a8" bg="#eaf0fb" note={`${activeRefs} active · ${pendingRefs} pending`}/>
        </Col>
        <Col xs={12} sm={6} xl={3}>
          <StatCard label="Hospitals Online"  value={HOSPITALS.length}      icon={<FiHeart/>}       color="#0e9f8e" bg="#e6f7f5" note="Nairobi & Kiambu"/>
        </Col>
        <Col xs={12} sm={6} xl={3}>
          <StatCard label="Bed Occupancy"     value={`${bedOccupancy}%`}    icon={<FiSettings/>}    color="#d97706" bg="#fef3e2" note={`${availBeds} of ${totalBeds} available`}/>
        </Col>
        <Col xs={12} sm={6} xl={3}>
          <StatCard label="Critical Alerts"   value={criticalHosps}         icon={<FiAlertCircle/>} color="#dc2626" bg="#fef2f2" note="hospitals below 20% capacity"/>
        </Col>
      </Row>

      <Card style={s.card} className="mb-4">
        <Card.Header style={s.cardHeader}>Quick Actions</Card.Header>
        <Card.Body className="d-flex flex-wrap gap-2">
          <QuickAction icon={<FiHeart size={14}/>}     label="Add Hospital"      variant="primary"  onClick={() => navigate("/hospitals")}/>
          <QuickAction icon={<FiBarChart2 size={14}/>} label="View Analytics"               onClick={() => navigate("/analytics")}/>
          <QuickAction icon={<FiUsers size={14}/>}     label="Manage Users"                 onClick={() => navigate("/users")}/>
          <QuickAction icon={<FiEye size={14}/>}       label="All Referrals"                onClick={() => navigate("/referrals")}/>
        </Card.Body>
      </Card>

      <Row className="g-3 mb-4">
        <Col xs={12} lg={8}><RecentReferralsTable referrals={recentReferrals}/></Col>
        <Col xs={12} lg={4}><AlertFeed/></Col>
      </Row>
    </>
  );
};

// ─────────────────────────────────────────
// HOSPITAL ADMIN DASHBOARD
// Stats: Active Referrals, Bed Availability, ICU Availability, Blood Inventory
// ─────────────────────────────────────────
const HospitalAdminDashboard = () => {
  const navigate = useNavigate();
  const { getHospitalId } = useAuth();
  const myHospital  = HOSPITALS.find((h) => h.id === getHospitalId());
  const myReferrals = MOCK_REFERRALS.filter(
    (r) => r.sourceHospitalId === getHospitalId() || r.destHospitalId === getHospitalId()
  );
  const activeMyRefs = myReferrals.filter((r) => r.status === "Active").length;
  const pendingMyRefs = myReferrals.filter((r) => r.status === "Pending").length;
  const bedPct = myHospital ? Math.round((myHospital.beds.available / myHospital.beds.total) * 100) : 0;
  const icuPct = myHospital ? Math.round((myHospital.icu.available  / myHospital.icu.total)  * 100) : 0;
  const totalBlood = myHospital ? Object.values(myHospital.blood).reduce((a,b) => a+b, 0) : 0;

  if (!myHospital) return (
    <div style={s.pageHeader}>
      <h2 style={s.pageTitle}>Hospital Admin Dashboard</h2>
      <p style={{ color:"#dc2626" }}>No hospital assigned. Contact System Admin.</p>
    </div>
  );

  return (
    <>
      <div style={s.pageHeader}>
        <div>
          <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:2 }}>
            <h2 style={s.pageTitle}>{myHospital.name}</h2>
            <span style={s.hospitalBadge}>{myHospital.level}</span>
          </div>
          <p style={s.pageSubtitle}>{myHospital.county} · {myHospital.phone}</p>
        </div>
      </div>

      <Row className="g-3 mb-4">
        <Col xs={12} sm={6} xl={3}>
          <StatCard label="Active Referrals"   value={activeMyRefs}
            icon={<FiActivity/>} color="#2563a8" bg="#eaf0fb"
            note={`${pendingMyRefs} awaiting review`}/>
        </Col>
        <Col xs={12} sm={6} xl={3}>
          <StatCard label="Bed Availability"
            value={`${myHospital.beds.available}/${myHospital.beds.total}`}
            icon={<FiHeart/>}
            color={bedPct>50?"#0e9f8e":bedPct>20?"#d97706":"#dc2626"}
            bg="#e6f7f5" note={`${bedPct}% available`}/>
        </Col>
        <Col xs={12} sm={6} xl={3}>
          <StatCard label="ICU Availability"
            value={`${myHospital.icu.available}/${myHospital.icu.total}`}
            icon={<FiAlertCircle/>}
            color={icuPct>50?"#0e9f8e":icuPct>20?"#d97706":"#dc2626"}
            bg="#fef3e2" note={`${icuPct}% available`}/>
        </Col>
        <Col xs={12} sm={6} xl={3}>
          <StatCard label="Blood Inventory"    value={totalBlood}
            icon={<FiDroplet/>} color="#dc2626" bg="#fef2f2"
            note="total units all groups"/>
        </Col>
      </Row>

      <Card style={s.card} className="mb-4">
        <Card.Header style={s.cardHeader}>Quick Actions</Card.Header>
        <Card.Body className="d-flex flex-wrap gap-2">
          <QuickAction icon={<FiSettings size={14}/>}  label="View Resources"   onClick={() => navigate("/resources")}/>
          <QuickAction icon={<FiShield size={14}/>}    label="Manage Staff"     onClick={() => navigate("/users")}/>
          <QuickAction icon={<FiActivity size={14}/>}  label="View Referrals"   onClick={() => navigate("/referrals")}/>
        </Card.Body>
      </Card>

      <Row className="g-3">
        <Col xs={12} lg={8}>
          <RecentReferralsTable referrals={myReferrals.slice(0,5)}/>
        </Col>
        <Col xs={12} lg={4}>
          <AlertFeed hospitalId={getHospitalId()}/>
        </Col>
      </Row>
    </>
  );
};

// ─────────────────────────────────────────
// DOCTOR DASHBOARD
// Stats: My Active Referrals, Critical Cases, Bed Availability, Blood Inventory
// ─────────────────────────────────────────
const DoctorDashboard = () => {
  const navigate = useNavigate();
  const { user, getHospitalId } = useAuth();
  const myHospital   = HOSPITALS.find((h) => h.id === getHospitalId());
  const myReferrals  = MOCK_REFERRALS.filter((r) => r.doctor === user?.name);
  const myActive     = myReferrals.filter((r) => r.status === "Active").length;
  const myCritical   = myReferrals.filter((r) => r.severity >= 80).length;
  const bedPct       = myHospital ? Math.round((myHospital.beds.available / myHospital.beds.total) * 100) : 0;
  const totalBlood   = myHospital ? Object.values(myHospital.blood).reduce((a,b) => a+b, 0) : 0;

  return (
    <>
      <div style={s.pageHeader}>
        <h2 style={s.pageTitle}>Doctor Dashboard</h2>
        <p style={s.pageSubtitle}>
          {user?.name} · {myHospital?.name || "Your hospital"}
        </p>
      </div>

      <Row className="g-3 mb-4">
        <Col xs={12} sm={6} xl={3}>
          <StatCard label="My Active Referrals" value={myActive}
            icon={<FiActivity/>} color="#2563a8" bg="#eaf0fb"
            note={`${myReferrals.length} total created`}/>
        </Col>
        <Col xs={12} sm={6} xl={3}>
          <StatCard label="Critical Cases" value={myCritical}
            icon={<FiAlertCircle/>} color="#dc2626" bg="#fef2f2"
            note="severity ≥ 80%"/>
        </Col>
        <Col xs={12} sm={6} xl={3}>
          <StatCard label="Bed Availability"
            value={myHospital ? `${myHospital.beds.available}/${myHospital.beds.total}` : "—"}
            icon={<FiHeart/>}
            color={bedPct>50?"#0e9f8e":bedPct>20?"#d97706":"#dc2626"}
            bg="#e6f7f5" note={`${bedPct}% available`}/>
        </Col>
        <Col xs={12} sm={6} xl={3}>
          <StatCard label="Blood Inventory" value={totalBlood}
            icon={<FiDroplet/>} color="#7c3aed" bg="#f3f0ff"
            note="units at my hospital"/>
        </Col>
      </Row>

      <Card style={s.card} className="mb-4">
        <Card.Header style={s.cardHeader}>Quick Actions</Card.Header>
        <Card.Body className="d-flex flex-wrap gap-2">
          <QuickAction icon={<FiPlus size={14}/>}     label="New Referral"    variant="primary" onClick={() => navigate("/referrals/new")}/>
          <QuickAction icon={<FiEye size={14}/>}      label="My Referrals"               onClick={() => navigate("/referrals")}/>
          <QuickAction icon={<FiBell size={14}/>}     label="Notifications"              onClick={() => navigate("/notifications")}/>
        </Card.Body>
      </Card>

      <RecentReferralsTable referrals={myReferrals.length > 0 ? myReferrals.slice(0,5) : recentReferrals}/>
    </>
  );
};

// ─────────────────────────────────────────
// DISPATCHER DASHBOARD
// Stats: Available Ambulances, Active Emergencies, Pending Dispatches, Avg Response Time
// Scope: Nairobi + Kiambu only
// ─────────────────────────────────────────
const DispatcherDashboard = () => {
  const navigate = useNavigate();
  // Dispatcher scoped to Nairobi + Kiambu
  const regionalHospitals = HOSPITALS.filter((h) => ["Nairobi","Kiambu"].includes(h.region));
  const regionalRefs      = MOCK_REFERRALS.filter((r) =>
    regionalHospitals.some((h) => h.id === r.sourceHospitalId || h.id === r.destHospitalId)
  );
  const activeEmergencies = regionalRefs.filter((r) => r.status === "Active" && r.severity >= 80).length;
  const pendingDispatch   = regionalRefs.filter((r) => r.status === "Pending").length;

  return (
    <>
      <div style={s.pageHeader}>
        <div>
          <h2 style={s.pageTitle}>Dispatcher Dashboard</h2>
          <p style={s.pageSubtitle}>Nairobi & Kiambu region · Ambulance tracking and emergency dispatch</p>
        </div>
      </div>

      <Row className="g-3 mb-4">
        <Col xs={12} sm={6} xl={3}>
          <StatCard label="Ambulances Available" value="5 / 8"
            icon={<FiTruck/>} color="#0e9f8e" bg="#e6f7f5"
            note="3 currently dispatched"/>
        </Col>
        <Col xs={12} sm={6} xl={3}>
          <StatCard label="Active Emergencies" value={activeEmergencies}
            icon={<FiAlertCircle/>} color="#dc2626" bg="#fef2f2"
            note="severity ≥ 80% in region"/>
        </Col>
        <Col xs={12} sm={6} xl={3}>
          <StatCard label="Pending Dispatches" value={pendingDispatch}
            icon={<FiActivity/>} color="#d97706" bg="#fef3e2"
            note="awaiting ambulance"/>
        </Col>
        <Col xs={12} sm={6} xl={3}>
          <StatCard label="Avg Response Time" value="14 min"
            icon={<FiClock/>} color="#2563a8" bg="#eaf0fb"
            note="Nairobi + Kiambu region"/>
        </Col>
      </Row>

      <Card style={s.card} className="mb-4">
        <Card.Header style={s.cardHeader}>Quick Actions</Card.Header>
        <Card.Body className="d-flex flex-wrap gap-2">
          <QuickAction icon={<FiMapPin size={14}/>}    label="View Map"           variant="primary" onClick={() => navigate("/map")}/>
          <QuickAction icon={<FiTruck size={14}/>}     label="Ambulance Tracking"            onClick={() => navigate("/ambulances")}/>
          <QuickAction icon={<FiRefreshCw size={14}/>} label="Dispatch History"               onClick={() => navigate("/dispatch-history")}/>
          <QuickAction icon={<FiBell size={14}/>}      label="Notifications"                 onClick={() => navigate("/notifications")}/>
        </Card.Body>
      </Card>

      <RecentReferralsTable referrals={regionalRefs.slice(0,5)}/>
    </>
  );
};

// ─────────────────────────────────────────
// STAFF DASHBOARD
// Stats: Available Beds, Available ICU, Blood Units, Today's Admissions
// ─────────────────────────────────────────
const StaffDashboard = () => {
  const navigate = useNavigate();
  const { getHospitalId } = useAuth();
  const myHospital = HOSPITALS.find((h) => h.id === getHospitalId());
  const totalBlood = myHospital ? Object.values(myHospital.blood).reduce((a,b) => a+b, 0) : 0;

  return (
    <>
      <div style={s.pageHeader}>
        <h2 style={s.pageTitle}>Hospital Staff Dashboard</h2>
        <p style={s.pageSubtitle}>
          {myHospital?.name || "Your facility"} · Patient registration and resource management
        </p>
      </div>

      <Row className="g-3 mb-4">
        <Col xs={12} sm={6} xl={3}>
          <StatCard label="Available Beds"
            value={myHospital?.beds.available ?? "—"}
            icon={<FiHeart/>} color="#0e9f8e" bg="#e6f7f5"
            note={`of ${myHospital?.beds.total ?? "—"} total`}/>
        </Col>
        <Col xs={12} sm={6} xl={3}>
          <StatCard label="Available ICU"
            value={myHospital?.icu.available ?? "—"}
            icon={<FiAlertCircle/>} color="#d97706" bg="#fef3e2"
            note={`of ${myHospital?.icu.total ?? "—"} total`}/>
        </Col>
        <Col xs={12} sm={6} xl={3}>
          <StatCard label="Blood Units"    value={totalBlood}
            icon={<FiDroplet/>} color="#dc2626" bg="#fef2f2"
            note="all groups combined"/>
        </Col>
        <Col xs={12} sm={6} xl={3}>
          <StatCard label="Today's Admissions" value={MOCK_PATIENTS.filter((p) => p.hospital_id === getHospitalId()).length}
            icon={<FiUsers/>} color="#2563a8" bg="#eaf0fb"
            note="registered patients"/>
        </Col>
      </Row>

      <Card style={s.card} className="mb-4">
        <Card.Header style={s.cardHeader}>Quick Actions</Card.Header>
        <Card.Body className="d-flex flex-wrap gap-2">
          <QuickAction icon={<FiUserPlus size={14}/>}  label="Register Patient"  variant="primary" onClick={() => navigate("/patients/register")}/>
          <QuickAction icon={<FiSettings size={14}/>}  label="Update Resources"             onClick={() => navigate("/resources")}/>
          <QuickAction icon={<FiDroplet size={14}/>}   label="Update Blood"                 onClick={() => navigate("/blood-bank")}/>
          <QuickAction icon={<FiBell size={14}/>}      label="Notifications"                onClick={() => navigate("/notifications")}/>
        </Card.Body>
      </Card>

      <AlertFeed hospitalId={getHospitalId()}/>
    </>
  );
};

// ─────────────────────────────────────────
// MAIN DASHBOARD — role switch
// ─────────────────────────────────────────
const Dashboard = () => {
  const { user } = useAuth();

  const renderDashboard = () => {
    switch (user?.role) {
      case "system_admin":   return <SystemAdminDashboard/>;
      case "hospital_admin": return <HospitalAdminDashboard/>;
      case "doctor":         return <DoctorDashboard/>;
      case "dispatcher":     return <DispatcherDashboard/>;
      case "staff":          return <StaffDashboard/>;
      default:               return <SystemAdminDashboard/>;
    }
  };

  return (
    <div style={s.appWrapper}>
      <AppNavbar/>
      <div style={s.bodyWrapper}>
        <Sidebar/>
        <main style={s.mainContent}>
          <Container fluid>{renderDashboard()}</Container>
        </main>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────
const s = {
  appWrapper:    { display:"flex", flexDirection:"column", minHeight:"100vh", backgroundColor:"#f0f4f8" },
  bodyWrapper:   { display:"flex", flex:1 },
  mainContent:   { flex:1, padding:"28px 24px", marginLeft:"240px", backgroundColor:"#f0f4f8" },
  pageHeader:    { marginBottom:24, paddingBottom:16, borderBottom:"1px solid #e5e7eb" },
  pageTitle:     { fontSize:"1.4rem", fontWeight:700, color:"#1f2937", marginBottom:2 },
  pageSubtitle:  { fontSize:"0.87rem", color:"#6b7280", margin:0 },
  systemBadge:   { fontSize:"0.72rem", fontWeight:700, backgroundColor:"#eaf0fb", color:"#2563a8", padding:"3px 10px", borderRadius:20, border:"1px solid #d1dce8", display:"flex", alignItems:"center" },
  hospitalBadge: { fontSize:"0.72rem", fontWeight:700, backgroundColor:"#e6f7f5", color:"#0e9f8e", padding:"3px 10px", borderRadius:20, border:"1px solid #99f6e4" },
  statCard:      { border:"1px solid #e5e7eb", borderRadius:10, boxShadow:"0 1px 4px rgba(0,0,0,0.06)", backgroundColor:"#fff", height:"100%" },
  statCardBody:  { display:"flex", alignItems:"center", gap:16, padding:"18px 20px" },
  statIcon:      { width:46, height:46, borderRadius:10, display:"flex", alignItems:"center", justifyContent:"center", fontSize:"1.2rem", flexShrink:0 },
  statLabel:     { fontSize:"0.78rem", color:"#6b7280", fontWeight:600, textTransform:"uppercase", letterSpacing:"0.04em", margin:0 },
  statValue:     { fontSize:"1.35rem", fontWeight:700, margin:0, marginTop:1, lineHeight:1.1 },
  statNote:      { fontSize:"0.72rem", color:"#9ca3af", margin:0, marginTop:3 },
  quickBtn:      { fontSize:"0.85rem", fontWeight:500, borderRadius:7, padding:"7px 14px" },
  card:          { border:"1px solid #e5e7eb", borderRadius:10, boxShadow:"0 1px 4px rgba(0,0,0,0.06)", backgroundColor:"#fff" },
  cardHeader:    { backgroundColor:"#f8fafc", borderBottom:"1px solid #e5e7eb", fontSize:"0.88rem", fontWeight:600, color:"#374151", padding:"11px 16px", display:"flex", alignItems:"center" },
  thead:         { backgroundColor:"#f8fafc", fontSize:"0.73rem", textTransform:"uppercase", letterSpacing:"0.04em", color:"#6b7280" },
  alertItem:     { padding:"9px 12px", marginBottom:8, backgroundColor:"#f8fafc", borderRadius:6 },
  alertMsg:      { fontSize:"0.84rem", color:"#1f2937", margin:0, fontWeight:500 },
  alertTime:     { fontSize:"0.74rem", color:"#9ca3af", margin:0, marginTop:2 },
};

export default Dashboard;
