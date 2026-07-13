/**
 * ReferralList.jsx — /referrals
 * --------------------------------
 * Tabbed referral list with search, filters, table and pagination.
 */

import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Container, Row, Col, Card, Table, Form,
  Button, Tab, Tabs, Badge, InputGroup, Pagination
} from "react-bootstrap";
import { FiPlus, FiSearch, FiEye, FiFilter } from "react-icons/fi";
import { toast } from "react-toastify";
import AppNavbar from "../../components/common/Navbar";
import Sidebar from "../../components/common/Sidebar";
import { StatusBadge, SeverityBar, PriorityBadge, formatDate } from "../../components/referrals/ReferralUtils";
import { useAuth } from "../../context/AuthContext";
import { useReferrals } from "../../context/ReferralContext";

const TABS    = ["All", "Pending", "Active", "Completed", "Rejected"];
const PAGE_SIZE = 6;

const ReferralList = () => {
  const navigate = useNavigate();
  const { hasRole, isSystemAdmin, isDispatcher, getHospitalId, user } = useAuth();
  const { referrals: allReferrals } = useReferrals();

  // Scope referrals by role:
  // system_admin + dispatcher → see ALL referrals
  // hospital_admin            → only referrals involving their hospital
  // doctor                    → only referrals they created
  const referrals = React.useMemo(() => {
    if (isSystemAdmin() || isDispatcher()) return allReferrals;
    if (hasRole("hospital_admin")) {
      const hid = getHospitalId();
      return allReferrals.filter(
        (r) => r.sourceHospitalId === hid || r.destHospitalId === hid
      );
    }
    if (hasRole("doctor")) {
      return allReferrals.filter((r) => r.doctor === user?.name);
    }
    return allReferrals;
  }, [allReferrals, user]);

  // Filter state
  const [activeTab,  setActiveTab]  = useState("All");
  const [search,     setSearch]     = useState("");
  const [filterSev,  setFilterSev]  = useState("");
  const [filterPri,  setFilterPri]  = useState("");
  const [page,       setPage]       = useState(1);

  // Counts per tab
  const counts = useMemo(() => {
    const c = { All: referrals.length };
    TABS.slice(1).forEach((t) => {
      c[t] = referrals.filter((r) => r.status === t).length;
    });
    return c;
  }, [referrals]);

  // Filtered + searched referrals
  const filtered = useMemo(() => {
    return referrals.filter((r) => {
      const matchTab = activeTab === "All" || r.status === activeTab;
      const matchSearch = r.patientName.toLowerCase().includes(search.toLowerCase()) ||
                          r.id.toLowerCase().includes(search.toLowerCase());
      const matchSev =
        !filterSev ||
        (filterSev === "Critical" && r.severity >= 80) ||
        (filterSev === "High"     && r.severity >= 60 && r.severity < 80) ||
        (filterSev === "Medium"   && r.severity >= 40 && r.severity < 60) ||
        (filterSev === "Low"      && r.severity < 40);
      const matchPri = !filterPri || r.priority === filterPri;
      return matchTab && matchSearch && matchSev && matchPri;
    });
  }, [activeTab, search, filterSev, filterPri, referrals]);

  // Pagination
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleTabChange = (tab) => { setActiveTab(tab); setPage(1); };
  const handleSearch    = (e)   => { setSearch(e.target.value); setPage(1); };

  return (
    <div style={s.appWrapper}>
      <AppNavbar />
      <div style={s.bodyWrapper}>
        <Sidebar />
        <main style={s.mainContent}>
          <Container fluid>

            {/* Header */}
            <div style={s.pageHeader}>
              <div>
                <h2 style={s.pageTitle}>Referral Management</h2>
                <p style={s.pageSubtitle}>Track and manage all patient referrals</p>
              </div>
              {/* Only doctors can initiate referrals */}
              {hasRole("doctor") && (
                <Button
                  style={s.newBtn}
                  onClick={() => navigate("/referrals/new")}
                  className="d-flex align-items-center gap-2"
                >
                  <FiPlus size={16} /> New Referral
                </Button>
              )}
            </div>

            {/* Stat cards */}
            <Row className="g-3 mb-4">
              {TABS.map((tab) => (
                <Col xs={6} sm={4} md={2} key={tab} style={{ flex: "1 1 0" }}>
                  <Card
                    style={{
                      ...s.statCard,
                      borderTop: `3px solid ${
                        tab === "All"       ? "#2563a8" :
                        tab === "Pending"   ? "#d97706" :
                        tab === "Active"    ? "#0e9f8e" :
                        tab === "Completed" ? "#16a34a" : "#dc2626"
                      }`,
                      cursor: "pointer",
                      outline: activeTab === tab ? "2px solid #2563a8" : "none",
                    }}
                    onClick={() => handleTabChange(tab)}
                  >
                    <Card.Body style={s.statBody}>
                      <p style={s.statLabel}>{tab}</p>
                      <p style={s.statValue}>{counts[tab] ?? 0}</p>
                    </Card.Body>
                  </Card>
                </Col>
              ))}
            </Row>

            {/* Search + Filters */}
            <Card style={s.filterCard} className="mb-3">
              <Card.Body style={{ padding: "14px 18px" }}>
                <Row className="g-2 align-items-center">
                  <Col xs={12} md={5}>
                    <InputGroup>
                      <InputGroup.Text style={s.searchIcon}><FiSearch size={15} /></InputGroup.Text>
                      <Form.Control
                        placeholder="Search by patient name or referral ID..."
                        value={search}
                        onChange={handleSearch}
                        style={s.searchInput}
                      />
                    </InputGroup>
                  </Col>
                  <Col xs={6} md={3}>
                    <Form.Select
                      style={s.filterSelect}
                      value={filterSev}
                      onChange={(e) => { setFilterSev(e.target.value); setPage(1); }}
                    >
                      <option value="">All Severities</option>
                      {["Critical", "High", "Medium", "Low"].map((v) => (
                        <option key={v} value={v}>{v}</option>
                      ))}
                    </Form.Select>
                  </Col>
                  <Col xs={6} md={3}>
                    <Form.Select
                      style={s.filterSelect}
                      value={filterPri}
                      onChange={(e) => { setFilterPri(e.target.value); setPage(1); }}
                    >
                      <option value="">All Priorities</option>
                      {["High", "Medium", "Low"].map((v) => (
                        <option key={v} value={v}>{v}</option>
                      ))}
                    </Form.Select>
                  </Col>
                  <Col xs={12} md={1} className="text-end">
                    <Button
                      variant="outline-secondary"
                      size="sm"
                      style={s.clearBtn}
                      onClick={() => { setSearch(""); setFilterSev(""); setFilterPri(""); setPage(1); }}
                    >
                      Clear
                    </Button>
                  </Col>
                </Row>
              </Card.Body>
            </Card>

            {/* Table */}
            <Card style={s.tableCard}>
              <Card.Header style={s.tableHeader}>
                <span>
                  Showing {paginated.length} of {filtered.length} referrals
                </span>
              </Card.Header>
              <Card.Body style={{ padding: 0 }}>
                <div style={{ overflowX: "auto" }}>
                  <Table hover style={s.table}>
                    <thead style={s.thead}>
                      <tr>
                        <th>ID</th>
                        <th>Patient</th>
                        <th>From</th>
                        <th>To</th>
                        <th>Severity</th>
                        <th>Priority</th>
                        <th>Status</th>
                        <th>Date</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginated.length === 0 ? (
                        <tr>
                          <td colSpan={9} style={s.emptyRow}>
                            No referrals found matching your filters.
                          </td>
                        </tr>
                      ) : (
                        paginated.map((r) => (
                          <tr key={r.id} style={s.trow}>
                            <td style={s.refId}>{r.id}</td>
                            <td style={{ fontWeight: 500 }}>{r.patientName}</td>
                            <td style={s.muted}>{r.sourceHospital}</td>
                            <td style={s.muted}>{r.destHospital}</td>
                            <td><SeverityBar score={r.severity} /></td>
                            <td><PriorityBadge priority={r.priority} /></td>
                            <td><StatusBadge status={r.status} /></td>
                            <td style={s.muted}>{formatDate(r.createdAt)}</td>
                            <td>
                              <Button
                                variant="outline-primary"
                                size="sm"
                                style={s.viewBtn}
                                onClick={() => navigate(`/referrals/${r.id}`)}
                                className="d-flex align-items-center gap-1"
                              >
                                <FiEye size={13} /> View
                              </Button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </Table>
                </div>
              </Card.Body>

              {/* Pagination */}
              {totalPages > 1 && (
                <Card.Footer style={s.paginationFooter}>
                  <Pagination size="sm" style={{ margin: 0 }}>
                    <Pagination.Prev disabled={page === 1} onClick={() => setPage(page - 1)} />
                    {[...Array(totalPages)].map((_, i) => (
                      <Pagination.Item
                        key={i + 1}
                        active={page === i + 1}
                        onClick={() => setPage(i + 1)}
                      >
                        {i + 1}
                      </Pagination.Item>
                    ))}
                    <Pagination.Next disabled={page === totalPages} onClick={() => setPage(page + 1)} />
                  </Pagination>
                </Card.Footer>
              )}
            </Card>

          </Container>
        </main>
      </div>
    </div>
  );
};

const s = {
  appWrapper:  { display: "flex", flexDirection: "column", minHeight: "100vh", backgroundColor: "#f0f4f8" },
  bodyWrapper: { display: "flex", flex: 1 },
  mainContent: { flex: 1, padding: "28px 24px", marginLeft: "240px", backgroundColor: "#f0f4f8" },
  pageHeader:  { display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "24px", paddingBottom: "16px", borderBottom: "1px solid #e5e7eb" },
  pageTitle:   { fontSize: "1.4rem", fontWeight: 700, color: "#1f2937", marginBottom: 2 },
  pageSubtitle:{ fontSize: "0.87rem", color: "#6b7280", margin: 0 },
  newBtn:      { height: 42, fontSize: "0.9rem", fontWeight: 600, borderRadius: 8, backgroundColor: "#2563a8", border: "none", padding: "0 18px" },
  statCard:    { border: "1px solid #e5e7eb", borderRadius: 10, boxShadow: "0 1px 4px rgba(0,0,0,0.05)", backgroundColor: "#fff" },
  statBody:    { padding: "14px 16px" },
  statLabel:   { fontSize: "0.75rem", color: "#6b7280", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em", margin: 0 },
  statValue:   { fontSize: "1.6rem", fontWeight: 700, color: "#1f2937", margin: 0, marginTop: 2 },
  filterCard:  { border: "1px solid #e5e7eb", borderRadius: 10, boxShadow: "0 1px 4px rgba(0,0,0,0.05)", backgroundColor: "#fff" },
  searchIcon:  { backgroundColor: "#f8fafc", borderColor: "#e5e7eb", color: "#9ca3af" },
  searchInput: { fontSize: "0.88rem", borderColor: "#e5e7eb", height: 38 },
  filterSelect:{ fontSize: "0.88rem", borderColor: "#e5e7eb", height: 38, borderRadius: 7 },
  clearBtn:    { fontSize: "0.8rem", borderRadius: 7, borderColor: "#e5e7eb", color: "#6b7280" },
  tableCard:   { border: "1px solid #e5e7eb", borderRadius: 10, boxShadow: "0 1px 4px rgba(0,0,0,0.05)", overflow: "hidden", backgroundColor: "#fff" },
  tableHeader: { backgroundColor: "#f8fafc", borderBottom: "1px solid #e5e7eb", fontSize: "0.85rem", color: "#6b7280", padding: "10px 16px" },
  table:       { marginBottom: 0, fontSize: "0.86rem" },
  thead:       { backgroundColor: "#f8fafc", fontSize: "0.74rem", textTransform: "uppercase", letterSpacing: "0.04em", color: "#6b7280" },
  trow:        { verticalAlign: "middle" },
  refId:       { fontFamily: "monospace", color: "#2563a8", fontWeight: 600 },
  muted:       { color: "#6b7280", fontSize: "0.83rem" },
  emptyRow:    { textAlign: "center", padding: "40px", color: "#9ca3af", fontSize: "0.9rem" },
  viewBtn:     { fontSize: "0.78rem", borderRadius: 6, padding: "3px 10px" },
  paginationFooter: { backgroundColor: "#f8fafc", borderTop: "1px solid #e5e7eb", padding: "10px 16px", display: "flex", justifyContent: "flex-end" },
};

export default ReferralList;
