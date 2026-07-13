/**
 * AnalyticsDashboard.jsx — /analytics
 * --------------------------------------
 * Reporting and insights hub for AfyaLink AI.
 *
 * Features:
 *  1. Stats cards with trend indicators
 *  2. 2x2 chart grid (Line, Bar, Pie, Doughnut)
 *  3. Recent referrals table
 *  4. Time period filter
 *  5. Export / Print placeholders
 *
 * API INTEGRATION:
 *  - Replace mock aggregations with GET /api/analytics/summary/?period=week
 *  - Replace chart data with   GET /api/analytics/charts/?period=week
 */

import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Container, Row, Col, Card, Button, Form, Table, Badge
} from "react-bootstrap";
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, PointElement,
  LineElement, BarElement, ArcElement,
  Title, Tooltip, Legend, Filler
} from "chart.js";
import { Line, Bar, Pie, Doughnut } from "react-chartjs-2";
import {
  FiTrendingUp, FiTrendingDown, FiMinus,
  FiActivity, FiClock, FiCheckCircle, FiAlertCircle,
  FiDownload, FiPrinter, FiExternalLink
} from "react-icons/fi";
import AppNavbar  from "../components/common/Navbar";
import Sidebar    from "../components/common/Sidebar";
import { MOCK_REFERRALS, HOSPITALS } from "../data/mockData";

// Register all Chart.js components we need
ChartJS.register(
  CategoryScale, LinearScale, PointElement,
  LineElement, BarElement, ArcElement,
  Title, Tooltip, Legend, Filler
);

// ─────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────
const PERIODS = ["Today", "This Week", "This Month", "This Year"];

const STATUS_COLORS = {
  Active:    "#2563a8",
  Pending:   "#d97706",
  Completed: "#16a34a",
  Rejected:  "#dc2626",
  Accepted:  "#0e9f8e",
};

// ─────────────────────────────────────────
// MOCK AGGREGATED DATA PER PERIOD
// API INTEGRATION: replace with API response
// ─────────────────────────────────────────
const PERIOD_STATS = {
  "Today":      { total: 4,   avgResponse: "11 min", acceptRate: 75,  critical: 1,  totalTrend: +12, respTrend: -8,  accTrend: +5,  critTrend: 0   },
  "This Week":  { total: 12,  avgResponse: "14 min", acceptRate: 67,  critical: 4,  totalTrend: +18, respTrend: +3,  accTrend: -4,  critTrend: +2  },
  "This Month": { total: 47,  avgResponse: "16 min", acceptRate: 71,  critical: 14, totalTrend: +9,  respTrend: -5,  accTrend: +8,  critTrend: -3  },
  "This Year":  { total: 284, avgResponse: "15 min", acceptRate: 73,  critical: 68, totalTrend: +34, respTrend: -12, accTrend: +11, critTrend: +6  },
};

// Line chart — referral trend last 7 days
const LINE_DATA = {
  labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  datasets: [
    {
      label: "Total Referrals",
      data: [3, 5, 4, 7, 6, 4, 8],
      borderColor: "#2563a8",
      backgroundColor: "rgba(37,99,168,0.08)",
      borderWidth: 2.5,
      pointBackgroundColor: "#2563a8",
      pointRadius: 4,
      pointHoverRadius: 6,
      fill: true,
      tension: 0.4,
    },
    {
      label: "Critical Cases",
      data: [1, 2, 1, 3, 2, 1, 2],
      borderColor: "#dc2626",
      backgroundColor: "rgba(220,38,38,0.06)",
      borderWidth: 2,
      pointBackgroundColor: "#dc2626",
      pointRadius: 4,
      pointHoverRadius: 6,
      fill: true,
      tension: 0.4,
    },
  ],
};

// Bar chart — top 5 hospitals by referral count
const BAR_DATA = {
  labels: [
    "KNH",
    "Kiambu L5",
    "Ruiru SCH",
    "Thika L5",
    "Gatundu SCH",
  ],
  datasets: [
    {
      label: "Referrals Sent",
      data: [5, 3, 4, 3, 2],
      backgroundColor: "rgba(37,99,168,0.75)",
      borderColor: "#2563a8",
      borderWidth: 1.5,
      borderRadius: 6,
    },
    {
      label: "Referrals Received",
      data: [6, 2, 1, 1, 1],
      backgroundColor: "rgba(14,159,142,0.75)",
      borderColor: "#0e9f8e",
      borderWidth: 1.5,
      borderRadius: 6,
    },
  ],
};

// Pie chart — severity distribution
const PIE_DATA = {
  labels: ["Critical (80–100%)", "High (60–79%)", "Medium (40–59%)", "Low (0–39%)"],
  datasets: [{
    data: [
      MOCK_REFERRALS.filter((r) => r.severity >= 80).length,
      MOCK_REFERRALS.filter((r) => r.severity >= 60 && r.severity < 80).length,
      MOCK_REFERRALS.filter((r) => r.severity >= 40 && r.severity < 60).length,
      MOCK_REFERRALS.filter((r) => r.severity < 40).length,
    ],
    backgroundColor: ["#dc2626", "#d97706", "#2563a8", "#16a34a"],
    borderColor:     ["#fff", "#fff", "#fff", "#fff"],
    borderWidth: 3,
    hoverOffset: 6,
  }],
};

// Doughnut chart — referral status breakdown
const DOUGHNUT_DATA = {
  labels: ["Active", "Pending", "Completed", "Rejected"],
  datasets: [{
    data: [
      MOCK_REFERRALS.filter((r) => r.status === "Active").length,
      MOCK_REFERRALS.filter((r) => r.status === "Pending").length,
      MOCK_REFERRALS.filter((r) => r.status === "Completed").length,
      MOCK_REFERRALS.filter((r) => r.status === "Rejected").length,
    ],
    backgroundColor: [
      "rgba(37,99,168,0.85)",
      "rgba(217,119,6,0.85)",
      "rgba(22,163,74,0.85)",
      "rgba(220,38,38,0.85)",
    ],
    borderColor: ["#fff","#fff","#fff","#fff"],
    borderWidth: 3,
    hoverOffset: 6,
  }],
};

// ─────────────────────────────────────────
// SHARED CHART OPTIONS
// ─────────────────────────────────────────
const baseOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: "bottom",
      labels: {
        font: { family: "Inter, sans-serif", size: 11 },
        padding: 14,
        boxWidth: 12,
        color: "#6b7280",
      },
    },
    tooltip: {
      backgroundColor: "rgba(31,41,55,0.92)",
      titleFont: { family: "Inter, sans-serif", size: 12, weight: "600" },
      bodyFont:  { family: "Inter, sans-serif", size: 11 },
      padding: 10,
      cornerRadius: 8,
    },
  },
};

const lineOptions = {
  ...baseOptions,
  plugins: {
    ...baseOptions.plugins,
    legend: { ...baseOptions.plugins.legend, position: "top" },
  },
  scales: {
    x: {
      grid: { color: "rgba(0,0,0,0.04)" },
      ticks: { font: { family: "Inter, sans-serif", size: 11 }, color: "#9ca3af" },
    },
    y: {
      beginAtZero: true,
      grid: { color: "rgba(0,0,0,0.06)" },
      ticks: {
        font: { family: "Inter, sans-serif", size: 11 }, color: "#9ca3af",
        stepSize: 1,
      },
    },
  },
};

const barOptions = {
  ...baseOptions,
  plugins: { ...baseOptions.plugins, legend: { ...baseOptions.plugins.legend, position: "top" } },
  scales: {
    x: { grid: { display: false }, ticks: { font: { family: "Inter, sans-serif", size: 11 }, color: "#9ca3af" } },
    y: { beginAtZero: true, grid: { color: "rgba(0,0,0,0.06)" }, ticks: { font: { family: "Inter, sans-serif", size: 11 }, color: "#9ca3af", stepSize: 1 } },
  },
};

const pieOptions  = { ...baseOptions };
const doughnutOptions = {
  ...baseOptions,
  cutout: "62%",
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

const SeverityChip = ({ score }) => {
  const color =
    score >= 80 ? "#dc2626" :
    score >= 60 ? "#d97706" :
    score >= 40 ? "#2563a8" : "#16a34a";
  const bg =
    score >= 80 ? "#fef2f2" :
    score >= 60 ? "#fef3e2" :
    score >= 40 ? "#eaf0fb" : "#dcfce7";
  return (
    <span style={{ backgroundColor: bg, color, fontSize: "0.73rem", fontWeight: 700, padding: "2px 9px", borderRadius: 20, border: `1px solid ${color}33` }}>
      {score}%
    </span>
  );
};

const StatusBadge = ({ status }) => {
  const map = { Active: "primary", Pending: "warning", Completed: "success", Rejected: "danger" };
  return <Badge bg={map[status] || "secondary"} style={{ fontSize: "0.73rem", padding: "3px 9px" }}>{status}</Badge>;
};

// Trend indicator arrow
const Trend = ({ value }) => {
  if (value === 0) return <span style={st.trendNeutral}><FiMinus size={12} /> 0%</span>;
  if (value > 0)   return <span style={st.trendUp}><FiTrendingUp size={12} /> +{value}%</span>;
  return               <span style={st.trendDown}><FiTrendingDown size={12} /> {value}%</span>;
};

// ─────────────────────────────────────────
// STAT CARD
// ─────────────────────────────────────────
const StatCard = ({ icon, label, value, trend, color, bg, note }) => (
  <Card style={{ ...st.statCard, borderTop: `3px solid ${color}` }}>
    <Card.Body style={st.statBody}>
      <div style={{ ...st.statIcon, color, backgroundColor: bg }}>{icon}</div>
      <div style={{ flex: 1 }}>
        <p style={st.statLabel}>{label}</p>
        <p style={{ ...st.statValue, color }}>{value}</p>
        <div style={st.statFooter}>
          <Trend value={trend} />
          {note && <span style={st.statNote}>{note}</span>}
        </div>
      </div>
    </Card.Body>
  </Card>
);

// ─────────────────────────────────────────
// CHART CARD WRAPPER
// ─────────────────────────────────────────
const ChartCard = ({ title, children, height = 260 }) => (
  <Card style={st.chartCard}>
    <Card.Header style={st.chartHeader}>{title}</Card.Header>
    <Card.Body style={{ padding: "16px 20px" }}>
      <div style={{ height }}>{children}</div>
    </Card.Body>
  </Card>
);

// ─────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────
const AnalyticsDashboard = () => {
  const navigate = useNavigate();
  const [period, setPeriod] = useState("This Week");

  const stats = PERIOD_STATS[period];

  // Recent referrals — last 5 sorted by date
  const recentReferrals = useMemo(() =>
    [...MOCK_REFERRALS]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 5),
    []
  );

  const handleExport = (type) => {
    // API INTEGRATION: call GET /api/analytics/export/?format=pdf&period=week
    alert(`Export as ${type} — will connect to backend API.`);
  };

  const handlePrint = () => window.print();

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
                <h2 style={st.pageTitle}>Analytics Dashboard</h2>
                <p style={st.pageSubtitle}>System-wide referral insights and performance metrics</p>
              </div>

              {/* Controls */}
              <div style={st.headerControls}>
                {/* Period filter */}
                <Form.Select
                  style={st.periodSelect}
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                >
                  {PERIODS.map((p) => <option key={p} value={p}>{p}</option>)}
                </Form.Select>

                {/* Export */}
                <div style={st.exportBtns}>
                  <Button
                    variant="outline-secondary"
                    size="sm"
                    style={st.exportBtn}
                    onClick={() => handleExport("CSV")}
                    className="d-flex align-items-center gap-1"
                  >
                    <FiDownload size={13} /> Export CSV
                  </Button>
                  <Button
                    variant="outline-secondary"
                    size="sm"
                    style={st.exportBtn}
                    onClick={() => handleExport("PDF")}
                    className="d-flex align-items-center gap-1"
                  >
                    <FiDownload size={13} /> Export PDF
                  </Button>
                  <Button
                    variant="outline-secondary"
                    size="sm"
                    style={st.exportBtn}
                    onClick={handlePrint}
                    className="d-flex align-items-center gap-1"
                  >
                    <FiPrinter size={13} /> Print
                  </Button>
                </div>
              </div>
            </div>

            {/* ── STAT CARDS ── */}
            <Row className="g-3 mb-4">
              <Col xs={12} sm={6} xl={3}>
                <StatCard
                  icon={<FiActivity size={18} />}
                  label="Total Referrals"
                  value={stats.total}
                  trend={stats.totalTrend}
                  color="#2563a8" bg="#eaf0fb"
                  note="vs previous period"
                />
              </Col>
              <Col xs={12} sm={6} xl={3}>
                <StatCard
                  icon={<FiClock size={18} />}
                  label="Avg Response Time"
                  value={stats.avgResponse}
                  trend={stats.respTrend}
                  color="#0e9f8e" bg="#e6f7f5"
                  note="dispatch to arrival"
                />
              </Col>
              <Col xs={12} sm={6} xl={3}>
                <StatCard
                  icon={<FiCheckCircle size={18} />}
                  label="Acceptance Rate"
                  value={`${stats.acceptRate}%`}
                  trend={stats.accTrend}
                  color="#16a34a" bg="#dcfce7"
                  note="referrals accepted"
                />
              </Col>
              <Col xs={12} sm={6} xl={3}>
                <StatCard
                  icon={<FiAlertCircle size={18} />}
                  label="Critical Cases"
                  value={stats.critical}
                  trend={stats.critTrend}
                  color="#dc2626" bg="#fef2f2"
                  note="severity ≥ 80%"
                />
              </Col>
            </Row>

            {/* ── CHARTS ROW 1 ── */}
            <Row className="g-3 mb-4">
              <Col xs={12} lg={7}>
                <ChartCard title="Referral Trends — Last 7 Days" height={280}>
                  <Line data={LINE_DATA} options={lineOptions} />
                </ChartCard>
              </Col>
              <Col xs={12} lg={5}>
                <ChartCard title="Referrals by Hospital (Top 5)" height={280}>
                  <Bar data={BAR_DATA} options={barOptions} />
                </ChartCard>
              </Col>
            </Row>

            {/* ── CHARTS ROW 2 ── */}
            <Row className="g-3 mb-4">
              <Col xs={12} md={6}>
                <ChartCard title="Severity Distribution" height={260}>
                  <Pie data={PIE_DATA} options={pieOptions} />
                </ChartCard>
              </Col>
              <Col xs={12} md={6}>
                <ChartCard title="Referral Status Breakdown" height={260}>
                  <Doughnut data={DOUGHNUT_DATA} options={doughnutOptions} />
                </ChartCard>
              </Col>
            </Row>

            {/* ── RECENT REFERRALS TABLE ── */}
            <Card style={st.tableCard}>
              <Card.Header style={st.tableHeader}>
                <span style={{ fontWeight: 600, color: "#374151", fontSize: "0.88rem" }}>
                  Recent Referrals
                </span>
                <Button
                  variant="link"
                  size="sm"
                  style={st.viewAllBtn}
                  onClick={() => navigate("/referrals")}
                  className="d-flex align-items-center gap-1"
                >
                  View All <FiExternalLink size={12} />
                </Button>
              </Card.Header>
              <Card.Body style={{ padding: 0 }}>
                <div style={{ overflowX: "auto" }}>
                  <Table hover style={st.table}>
                    <thead style={st.thead}>
                      <tr>
                        <th>ID</th>
                        <th>Patient</th>
                        <th>From</th>
                        <th>To</th>
                        <th>Severity</th>
                        <th>Status</th>
                        <th>Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentReferrals.map((r) => (
                        <tr
                          key={r.id}
                          style={{ ...st.trow, cursor: "pointer" }}
                          onClick={() => navigate(`/referrals/${r.id}`)}
                        >
                          <td style={st.refId}>{r.id}</td>
                          <td style={{ fontWeight: 500, fontSize: "0.87rem" }}>{r.patientName}</td>
                          <td style={st.muted}>{r.sourceHospital}</td>
                          <td style={st.muted}>{r.destHospital}</td>
                          <td><SeverityChip score={r.severity} /></td>
                          <td><StatusBadge status={r.status} /></td>
                          <td style={st.muted}>{timeAgo(r.createdAt)}</td>
                        </tr>
                      ))}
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
  appWrapper:     { display: "flex", flexDirection: "column", minHeight: "100vh", backgroundColor: "#f0f4f8" },
  bodyWrapper:    { display: "flex", flex: 1 },
  mainContent:    { flex: 1, padding: "28px 24px", marginLeft: "240px", backgroundColor: "#f0f4f8" },
  // Header
  pageHeader:     { display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 24, paddingBottom: 16, borderBottom: "1px solid #e5e7eb" },
  pageTitle:      { fontSize: "1.4rem", fontWeight: 700, color: "#1f2937", marginBottom: 2 },
  pageSubtitle:   { fontSize: "0.87rem", color: "#6b7280", margin: 0 },
  headerControls: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" },
  periodSelect:   { fontSize: "0.85rem", borderColor: "#e5e7eb", borderRadius: 8, height: 36, minWidth: 130, color: "#374151" },
  exportBtns:     { display: "flex", gap: 6 },
  exportBtn:      { fontSize: "0.78rem", borderRadius: 7, borderColor: "#e5e7eb", color: "#6b7280", height: 34, padding: "0 10px" },
  // Stat cards
  statCard:       { border: "1px solid #e5e7eb", borderRadius: 10, boxShadow: "0 1px 4px rgba(0,0,0,0.06)", backgroundColor: "#fff", height: "100%" },
  statBody:       { display: "flex", alignItems: "flex-start", gap: 14, padding: "18px 18px" },
  statIcon:       { width: 44, height: 44, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  statLabel:      { fontSize: "0.75rem", color: "#6b7280", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em", margin: 0 },
  statValue:      { fontSize: "1.5rem", fontWeight: 700, margin: "2px 0 4px", lineHeight: 1.1 },
  statFooter:     { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" },
  statNote:       { fontSize: "0.72rem", color: "#9ca3af" },
  // Trend
  trendUp:        { fontSize: "0.75rem", fontWeight: 600, color: "#16a34a", display: "flex", alignItems: "center", gap: 3 },
  trendDown:      { fontSize: "0.75rem", fontWeight: 600, color: "#dc2626", display: "flex", alignItems: "center", gap: 3 },
  trendNeutral:   { fontSize: "0.75rem", fontWeight: 600, color: "#9ca3af", display: "flex", alignItems: "center", gap: 3 },
  // Chart cards
  chartCard:      { border: "1px solid #e5e7eb", borderRadius: 10, boxShadow: "0 1px 4px rgba(0,0,0,0.06)", backgroundColor: "#fff", height: "100%" },
  chartHeader:    { backgroundColor: "#f8fafc", borderBottom: "1px solid #e5e7eb", fontSize: "0.88rem", fontWeight: 600, color: "#374151", padding: "11px 18px", borderRadius: "10px 10px 0 0" },
  // Table
  tableCard:      { border: "1px solid #e5e7eb", borderRadius: 10, boxShadow: "0 1px 4px rgba(0,0,0,0.06)", overflow: "hidden", backgroundColor: "#fff" },
  tableHeader:    { backgroundColor: "#f8fafc", borderBottom: "1px solid #e5e7eb", padding: "10px 16px", display: "flex", alignItems: "center", justifyContent: "space-between" },
  viewAllBtn:     { fontSize: "0.8rem", color: "#2563a8", textDecoration: "none", padding: "0 4px", display: "flex", alignItems: "center", gap: 4 },
  table:          { marginBottom: 0, fontSize: "0.86rem" },
  thead:          { backgroundColor: "#f8fafc", fontSize: "0.74rem", textTransform: "uppercase", letterSpacing: "0.04em", color: "#6b7280" },
  trow:           { verticalAlign: "middle" },
  refId:          { fontFamily: "monospace", color: "#2563a8", fontWeight: 600, fontSize: "0.82rem" },
  muted:          { color: "#6b7280", fontSize: "0.83rem" },
};

export default AnalyticsDashboard;
