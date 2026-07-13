/**
 * GISMap.jsx — /map
 * -------------------
 * Full-page interactive GIS map for AfyaLink AI.
 *
 * Marker types:
 *  - Hospitals  → coloured pin icons (green/yellow/red by capacity)
 *  - Ambulances → 🚑 emoji markers with coloured glow ring by status
 *  - Routes     → coloured polylines by severity/status
 */

import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  MapContainer, TileLayer, Marker, Popup,
  Polyline, useMap
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  FiSearch, FiEye, FiEyeOff, FiRefreshCw,
  FiHeart, FiTruck, FiActivity, FiAlertCircle,
  FiX, FiChevronRight, FiChevronLeft
} from "react-icons/fi";
import AppNavbar from "../components/common/Navbar";
import { HOSPITALS, MOCK_REFERRALS } from "../data/mockData";

// ─────────────────────────────────────────
// LEAFLET DEFAULT ICON FIX
// ─────────────────────────────────────────
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl:       "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl:     "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

// ─────────────────────────────────────────
// HOSPITAL MARKER — coloured pin
// Uses leaflet-color-markers from GitHub CDN
// ─────────────────────────────────────────
const makePinIcon = (color) =>
  new L.Icon({
    iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${color}.png`,
    shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
    iconSize: [25, 41], iconAnchor: [12, 41],
    popupAnchor: [1, -34], shadowSize: [41, 41],
  });

const pinIcons = {
  green:  makePinIcon("green"),
  yellow: makePinIcon("yellow"),
  red:    makePinIcon("red"),
};

const hospitalIcon = (hospital) => {
  const bedPct = hospital.beds.total ? (hospital.beds.available / hospital.beds.total) * 100 : 0;
  const icuPct = hospital.icu.total  ? (hospital.icu.available  / hospital.icu.total)  * 100 : 0;
  const pct    = Math.min(bedPct, icuPct);
  if (pct > 50) return pinIcons.green;
  if (pct > 20) return pinIcons.yellow;
  return pinIcons.red;
};

// ─────────────────────────────────────────
// AMBULANCE MARKER — custom DivIcon
// Shows a 🚑 emoji inside a coloured glowing circle
// ring colour = status:
//   green  → available
//   orange → en route
//   red    → emergency (with pulse animation)
// ─────────────────────────────────────────
const ambulanceStatusColor = (status) => {
  if (status === "emergency") return "#dc2626";
  if (status === "en_route")  return "#d97706";
  return "#16a34a";
};

const makeAmbulanceIcon = (status) => {
  const color   = ambulanceStatusColor(status);
  const pulse   = status === "emergency";
  const html = `
    <div style="
      position: relative;
      width: 36px;
      height: 36px;
      display: flex;
      align-items: center;
      justify-content: center;
    ">
      ${pulse ? `
        <div style="
          position: absolute;
          width: 36px; height: 36px;
          border-radius: 50%;
          background-color: ${color};
          opacity: 0.25;
          animation: ambPulse 1.4s ease-out infinite;
        "></div>
      ` : ""}
      <div style="
        width: 32px; height: 32px;
        border-radius: 50%;
        background-color: #ffffff;
        border: 2.5px solid ${color};
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 16px;
        box-shadow: 0 2px 6px rgba(0,0,0,0.18);
        position: relative;
        z-index: 1;
      ">🚑</div>
    </div>
  `;
  return L.divIcon({
    html,
    className: "",           // remove leaflet default white box
    iconSize:    [36, 36],
    iconAnchor:  [18, 18],
    popupAnchor: [0, -20],
  });
};

// ─────────────────────────────────────────
// SIMULATED AMBULANCES
// API INTEGRATION: replace with GET /api/ambulances/ + WebSocket
// ─────────────────────────────────────────
const INITIAL_AMBULANCES = [
  { id: "AMB-01", name: "Nairobi Central Unit 1", status: "available",  lat: -1.2850, lng: 36.8200 },
  { id: "AMB-02", name: "Westlands Unit 2",        status: "en_route",   lat: -1.2634, lng: 36.7973 },
  { id: "AMB-03", name: "Thika Road Unit 3",       status: "emergency",  lat: -1.2200, lng: 36.8800 },
  { id: "AMB-04", name: "Karen Unit 4",             status: "available",  lat: -1.3190, lng: 36.7150 },
  { id: "AMB-05", name: "Kiambu Unit 5",            status: "en_route",   lat: -1.1740, lng: 36.8360 },
  { id: "AMB-06", name: "Thika Unit 6",             status: "available",  lat: -1.0340, lng: 37.0700 },
  { id: "AMB-07", name: "Ruiru Unit 7",             status: "emergency",  lat: -1.1470, lng: 36.9620 },
];

const ambulanceStatusLabel = (status) => {
  if (status === "emergency") return "🚨 Emergency";
  if (status === "en_route")  return "🚑 En Route";
  return "✅ Available";
};

// ─────────────────────────────────────────
// REFERRAL ROUTES
// ─────────────────────────────────────────
const routeColor = (referral) => {
  if (referral.severity >= 80)      return "#dc2626";
  if (referral.status === "Active") return "#0e9f8e";
  return "#d97706";
};

const activeRoutes = MOCK_REFERRALS.filter(
  (r) => ["Pending", "Active"].includes(r.status)
).map((r) => {
  const src = HOSPITALS.find((h) => h.id === r.sourceHospitalId);
  const dst = HOSPITALS.find((h) => h.id === r.destHospitalId);
  if (!src || !dst) return null;
  return { ...r, srcLatLng: [src.lat, src.lng], dstLatLng: [dst.lat, dst.lng] };
}).filter(Boolean);

// ─────────────────────────────────────────
// RESET VIEW — must live inside <MapContainer>
// ─────────────────────────────────────────
const ResetView = ({ trigger }) => {
  const map = useMap();
  useEffect(() => {
    if (trigger > 0) map.setView([-1.2864, 36.8172], 11, { animate: true });
  }, [trigger, map]);
  return null;
};

// ─────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────
const bloodSummary = (blood) =>
  Object.entries(blood).filter(([, v]) => v > 0).map(([g, v]) => `${g}:${v}`).join("  ");

// ─────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────
const GISMap = () => {
  const navigate = useNavigate();

  const [showHospitals,  setShowHospitals]  = useState(true);
  const [showAmbulances, setShowAmbulances] = useState(true);
  const [showRoutes,     setShowRoutes]     = useState(true);
  const [panelOpen,      setPanelOpen]      = useState(true);
  const [hospitalSearch, setHospitalSearch] = useState("");
  const [selectedRoute,  setSelectedRoute]  = useState(null);
  const [resetTrigger,   setResetTrigger]   = useState(0);
  const [ambulances,     setAmbulances]     = useState(INITIAL_AMBULANCES);

  // Drift en_route + emergency ambulances every 4s
  useEffect(() => {
    const interval = setInterval(() => {
      setAmbulances((prev) =>
        prev.map((a) => {
          if (a.status === "available") return a;
          const drift = () => (Math.random() - 0.5) * 0.003;
          return { ...a, lat: a.lat + drift(), lng: a.lng + drift() };
        })
      );
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const filteredHospitals = HOSPITALS.filter((h) =>
    h.name.toLowerCase().includes(hospitalSearch.toLowerCase())
  );

  const activeAmbulances  = ambulances.filter((a) => a.status !== "available").length;
  const criticalHospitals = HOSPITALS.filter(
    (h) => (h.beds.available / h.beds.total) < 0.2 ||
            (h.icu.available  / h.icu.total)  < 0.2
  ).length;

  return (
    <div style={st.pageWrapper}>
      {/* Pulse animation keyframes injected once */}
      <style>{`
        @keyframes ambPulse {
          0%   { transform: scale(1);   opacity: 0.25; }
          70%  { transform: scale(2.2); opacity: 0;    }
          100% { transform: scale(1);   opacity: 0;    }
        }
      `}</style>

      <AppNavbar />

      <div style={st.mapWrapper}>

        {/* MAP */}
        <MapContainer center={[-1.2864, 36.8172]} zoom={11} style={st.map} zoomControl>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ResetView trigger={resetTrigger} />

          {/* Hospital markers */}
          {showHospitals && filteredHospitals.map((h) => {
            const bedPct = Math.round((h.beds.available / h.beds.total) * 100);
            const icuPct = Math.round((h.icu.available  / h.icu.total)  * 100);
            return (
              <Marker key={h.id} position={[h.lat, h.lng]} icon={hospitalIcon(h)}>
                <Popup maxWidth={260}>
                  <div style={st.popup}>
                    <p style={st.popupTitle}>{h.name}</p>
                    <p style={st.popupSub}>{h.level} · {h.county}</p>
                    <div style={st.popupRow}>
                      <span style={st.popupLabel}>Beds</span>
                      <span style={{ ...st.popupVal, color: bedPct > 50 ? "#16a34a" : bedPct > 20 ? "#d97706" : "#dc2626" }}>
                        {h.beds.available} / {h.beds.total} ({bedPct}%)
                      </span>
                    </div>
                    <div style={st.popupRow}>
                      <span style={st.popupLabel}>ICU</span>
                      <span style={{ ...st.popupVal, color: icuPct > 50 ? "#16a34a" : icuPct > 20 ? "#d97706" : "#dc2626" }}>
                        {h.icu.available} / {h.icu.total} ({icuPct}%)
                      </span>
                    </div>
                    <div style={st.popupRow}>
                      <span style={st.popupLabel}>Blood</span>
                      <span style={{ ...st.popupVal, fontSize: "0.72rem" }}>{bloodSummary(h.blood)}</span>
                    </div>
                    <div style={st.popupRow}>
                      <span style={st.popupLabel}>Phone</span>
                      <span style={st.popupVal}>{h.phone}</span>
                    </div>
                    <button style={st.popupBtn} onClick={() => navigate("/hospitals")}>
                      View Details <FiChevronRight size={12} />
                    </button>
                  </div>
                </Popup>
              </Marker>
            );
          })}

          {/* Ambulance markers */}
          {showAmbulances && ambulances.map((a) => (
            <Marker
              key={a.id}
              position={[a.lat, a.lng]}
              icon={makeAmbulanceIcon(a.status)}
            >
              <Popup maxWidth={200}>
                <div style={st.popup}>
                  <p style={st.popupTitle}>🚑 {a.name}</p>
                  <p style={st.popupSub}>{a.id}</p>
                  <div style={st.popupRow}>
                    <span style={st.popupLabel}>Status</span>
                    <span style={{ ...st.popupVal, color: ambulanceStatusColor(a.status), fontWeight: 700 }}>
                      {ambulanceStatusLabel(a.status)}
                    </span>
                  </div>
                  <div style={st.popupRow}>
                    <span style={st.popupLabel}>Position</span>
                    <span style={st.popupVal}>{a.lat.toFixed(4)}, {a.lng.toFixed(4)}</span>
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}

          {/* Referral routes */}
          {showRoutes && activeRoutes.map((r) => (
            <Polyline
              key={r.id}
              positions={[r.srcLatLng, r.dstLatLng]}
              pathOptions={{
                color:     routeColor(r),
                weight:    r.severity >= 80 ? 4 : 3,
                dashArray: r.status === "Pending" ? "8 6" : null,
                opacity:   0.85,
              }}
              eventHandlers={{ click: () => setSelectedRoute(r) }}
            />
          ))}
        </MapContainer>

        {/* CONTROLS PANEL */}
        <div style={{ ...st.panel, right: panelOpen ? 0 : "-296px" }}>
          <button style={st.panelToggle} onClick={() => setPanelOpen(!panelOpen)}>
            {panelOpen ? <FiChevronRight size={16} /> : <FiChevronLeft size={16} />}
          </button>

          <div style={st.panelInner}>
            <p style={st.panelTitle}>Map Controls</p>

            {/* Search */}
            <div style={st.searchWrap}>
              <FiSearch size={13} style={st.searchIconStyle} />
              <input
                style={st.searchInput}
                placeholder="Search hospitals..."
                value={hospitalSearch}
                onChange={(e) => setHospitalSearch(e.target.value)}
              />
              {hospitalSearch && (
                <button style={st.clearSearch} onClick={() => setHospitalSearch("")}>
                  <FiX size={12} />
                </button>
              )}
            </div>

            {/* Toggles */}
            <p style={st.panelSection}>Layers</p>
            <ToggleRow icon={<FiHeart size={13} />}    label="Hospitals"       active={showHospitals}  color="#2563a8" onToggle={() => setShowHospitals(!showHospitals)} />
            <ToggleRow icon={<FiTruck size={13} />}    label="Ambulances"      active={showAmbulances} color="#0e9f8e" onToggle={() => setShowAmbulances(!showAmbulances)} />
            <ToggleRow icon={<FiActivity size={13} />} label="Referral Routes" active={showRoutes}     color="#d97706" onToggle={() => setShowRoutes(!showRoutes)} />

            {/* Legend */}
            <p style={st.panelSection}>Legend</p>

            <p style={st.legendGroupLabel}>Hospital Capacity</p>
            {[
              { color: "#16a34a", label: "Available > 50%" },
              { color: "#d97706", label: "Available 20–50%" },
              { color: "#dc2626", label: "Available < 20% (Critical)" },
            ].map((l) => (
              <div key={l.label} style={st.legendRow}>
                <span style={{ ...st.legendDot, backgroundColor: l.color }} />
                <span style={st.legendLabel}>{l.label}</span>
              </div>
            ))}

            <p style={{ ...st.legendGroupLabel, marginTop: 10 }}>Ambulance Status</p>
            {[
              { color: "#16a34a", emoji: "🚑", label: "Available" },
              { color: "#d97706", emoji: "🚑", label: "En Route" },
              { color: "#dc2626", emoji: "🚑", label: "Emergency (pulsing)" },
            ].map((l) => (
              <div key={l.label} style={st.legendRow}>
                <span style={{ ...st.legendRing, borderColor: l.color }}>{l.emoji}</span>
                <span style={st.legendLabel}>{l.label}</span>
              </div>
            ))}

            <p style={{ ...st.legendGroupLabel, marginTop: 10 }}>Referral Routes</p>
            {[
              { color: "#dc2626", label: "Critical (severity ≥ 80%)", dash: false },
              { color: "#0e9f8e", label: "Active referral",           dash: false },
              { color: "#d97706", label: "Pending referral",          dash: true  },
            ].map((l) => (
              <div key={l.label} style={st.legendRow}>
                <svg width="22" height="6" style={{ flexShrink: 0 }}>
                  <line x1="0" y1="3" x2="22" y2="3" stroke={l.color} strokeWidth="2.5" strokeDasharray={l.dash ? "5 3" : "0"} />
                </svg>
                <span style={st.legendLabel}>{l.label}</span>
              </div>
            ))}

            {/* Reset */}
            <button style={st.resetBtn} onClick={() => setResetTrigger((n) => n + 1)}>
              <FiRefreshCw size={13} style={{ marginRight: 6 }} /> Reset View
            </button>
          </div>
        </div>

        {/* SELECTED ROUTE TOOLTIP */}
        {selectedRoute && (
          <div style={st.routeTooltip}>
            <div style={st.routeTooltipInner}>
              <p style={st.routeId}>{selectedRoute.id}</p>
              <p style={st.routePatient}>{selectedRoute.patientName}</p>
              <p style={st.routeHospitals}>{selectedRoute.sourceHospital} → {selectedRoute.destHospital}</p>
              <div style={st.routeBadges}>
                <span style={{ ...st.routeBadge, backgroundColor: routeColor(selectedRoute) + "22", color: routeColor(selectedRoute), border: `1px solid ${routeColor(selectedRoute)}44` }}>
                  Severity {selectedRoute.severity}%
                </span>
                <span style={st.routeStatusBadge}>{selectedRoute.status}</span>
              </div>
              <button style={st.routeViewBtn} onClick={() => navigate(`/referrals/${selectedRoute.id}`)}>
                View Referral <FiChevronRight size={12} />
              </button>
            </div>
            <button style={st.routeClose} onClick={() => setSelectedRoute(null)}>
              <FiX size={14} />
            </button>
          </div>
        )}

        {/* BOTTOM STATS BAR */}
        <div style={st.statsBar}>
          {[
            { icon: <FiHeart size={14} />,      label: "Total Hospitals",   value: HOSPITALS.length,                color: "#60a5fa" },
            { icon: <FiTruck size={14} />,       label: "Active Ambulances", value: activeAmbulances,               color: "#34d399" },
            { icon: <FiActivity size={14} />,    label: "Active Referrals",  value: activeRoutes.length,            color: "#fbbf24" },
            { icon: <FiAlertCircle size={14} />, label: "Critical Alerts",   value: criticalHospitals,              color: "#f87171" },
          ].map((s) => (
            <div key={s.label} style={st.statItem}>
              <span style={{ ...st.statIcon, color: s.color }}>{s.icon}</span>
              <span style={{ ...st.statValue, color: s.color }}>{s.value}</span>
              <span style={st.statLabel}>{s.label}</span>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
};

// ─────────────────────────────────────────
// TOGGLE ROW
// ─────────────────────────────────────────
const ToggleRow = ({ icon, label, active, color, onToggle }) => (
  <div style={st.toggleRow}>
    <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
      <span style={{ color, opacity: active ? 1 : 0.4 }}>{icon}</span>
      <span style={{ ...st.toggleLabel, opacity: active ? 1 : 0.5 }}>{label}</span>
    </div>
    <button style={{ ...st.toggleBtn, backgroundColor: active ? color : "#e5e7eb" }} onClick={onToggle}>
      {active ? <FiEye size={12} color="#fff" /> : <FiEyeOff size={12} color="#9ca3af" />}
    </button>
  </div>
);

// ─────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────
const STATS_H = "52px";

const st = {
  pageWrapper:      { display: "flex", flexDirection: "column", height: "100vh", overflow: "hidden" },
  mapWrapper:       { position: "relative", flex: 1, overflow: "hidden" },
  map:              { height: "100%", width: "100%", zIndex: 1 },
  panel:            { position: "absolute", top: 10, bottom: `calc(${STATS_H} + 10px)`, width: "280px", backgroundColor: "rgba(255,255,255,0.97)", boxShadow: "-2px 0 12px rgba(0,0,0,0.10)", borderRadius: "12px 0 0 12px", zIndex: 1000, transition: "right 0.25s ease", display: "flex", flexDirection: "column" },
  panelToggle:      { position: "absolute", left: -32, top: "50%", transform: "translateY(-50%)", width: 32, height: 48, backgroundColor: "rgba(255,255,255,0.97)", border: "1px solid #e5e7eb", borderRight: "none", borderRadius: "8px 0 0 8px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#6b7280", boxShadow: "-2px 0 6px rgba(0,0,0,0.08)" },
  panelInner:       { flex: 1, overflowY: "auto", padding: "16px 16px 12px" },
  panelTitle:       { fontSize: "0.88rem", fontWeight: 700, color: "#1f2937", marginBottom: 12 },
  panelSection:     { fontSize: "0.68rem", fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.08em", margin: "14px 0 8px" },
  searchWrap:       { position: "relative", marginBottom: 4 },
  searchIconStyle:  { position: "absolute", left: 9, top: "50%", transform: "translateY(-50%)", color: "#9ca3af", pointerEvents: "none" },
  searchInput:      { width: "100%", padding: "7px 28px", fontSize: "0.83rem", border: "1px solid #e5e7eb", borderRadius: 7, outline: "none", color: "#1f2937", backgroundColor: "#f8fafc" },
  clearSearch:      { position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "#9ca3af", cursor: "pointer", padding: 2, display: "flex" },
  toggleRow:        { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid #f3f4f6" },
  toggleLabel:      { fontSize: "0.83rem", color: "#374151", fontWeight: 500 },
  toggleBtn:        { width: 28, height: 28, borderRadius: "50%", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "background-color 0.2s", flexShrink: 0 },
  legendGroupLabel: { fontSize: "0.72rem", fontWeight: 600, color: "#6b7280", margin: "0 0 5px" },
  legendRow:        { display: "flex", alignItems: "center", gap: 7, marginBottom: 5 },
  legendDot:        { width: 10, height: 10, borderRadius: "50%", flexShrink: 0 },
  legendRing:       { width: 20, height: 20, borderRadius: "50%", border: "2px solid", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "10px", flexShrink: 0, backgroundColor: "#fff" },
  legendLabel:      { fontSize: "0.78rem", color: "#4b5563" },
  resetBtn:         { width: "100%", marginTop: 14, padding: "8px 0", backgroundColor: "#f0f4f8", border: "1px solid #e5e7eb", borderRadius: 8, fontSize: "0.82rem", fontWeight: 600, color: "#374151", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" },
  popup:            { minWidth: 200, fontFamily: "Inter, sans-serif" },
  popupTitle:       { fontSize: "0.9rem", fontWeight: 700, color: "#1f2937", margin: "0 0 2px" },
  popupSub:         { fontSize: "0.75rem", color: "#9ca3af", margin: "0 0 8px" },
  popupRow:         { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8, marginBottom: 5 },
  popupLabel:       { fontSize: "0.73rem", fontWeight: 600, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.04em", flexShrink: 0 },
  popupVal:         { fontSize: "0.8rem", color: "#374151", fontWeight: 500, textAlign: "right" },
  popupBtn:         { width: "100%", marginTop: 10, fontSize: "0.78rem", fontWeight: 600, borderRadius: 6, backgroundColor: "#2563a8", border: "none", color: "#fff", padding: "6px 0", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 4 },
  routeTooltip:     { position: "absolute", bottom: `calc(${STATS_H} + 12px)`, left: "50%", transform: "translateX(-50%)", backgroundColor: "#fff", border: "1px solid #e5e7eb", borderRadius: 12, boxShadow: "0 4px 16px rgba(0,0,0,0.12)", padding: "14px 16px", zIndex: 1000, display: "flex", alignItems: "flex-start", gap: 12, maxWidth: 480, width: "90%" },
  routeTooltipInner:{ flex: 1 },
  routeId:          { fontSize: "0.72rem", fontFamily: "monospace", color: "#2563a8", fontWeight: 700, margin: 0 },
  routePatient:     { fontSize: "0.92rem", fontWeight: 700, color: "#1f2937", margin: "2px 0" },
  routeHospitals:   { fontSize: "0.78rem", color: "#6b7280", margin: 0 },
  routeBadges:      { display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" },
  routeBadge:       { fontSize: "0.72rem", fontWeight: 600, padding: "2px 8px", borderRadius: 20 },
  routeStatusBadge: { fontSize: "0.72rem", fontWeight: 600, padding: "2px 8px", borderRadius: 20, backgroundColor: "#eaf0fb", color: "#2563a8", border: "1px solid #d1dce8" },
  routeViewBtn:     { marginTop: 8, padding: "5px 12px", fontSize: "0.78rem", fontWeight: 600, borderRadius: 7, backgroundColor: "#2563a8", color: "#fff", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 4 },
  routeClose:       { background: "none", border: "none", color: "#9ca3af", cursor: "pointer", padding: 2, flexShrink: 0 },
  statsBar:         { position: "absolute", bottom: 0, left: 0, right: 0, height: STATS_H, backgroundColor: "rgba(26,58,92,0.95)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "space-around", padding: "0 20px", zIndex: 1000, borderTop: "1px solid rgba(255,255,255,0.1)" },
  statItem:         { display: "flex", alignItems: "center", gap: 8 },
  statIcon:         { display: "flex", alignItems: "center" },
  statValue:        { fontSize: "1.15rem", fontWeight: 700 },
  statLabel:        { fontSize: "0.75rem", color: "rgba(255,255,255,0.55)", fontWeight: 500 },
};

export default GISMap;
