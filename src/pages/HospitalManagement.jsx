/**
 * HospitalManagement.jsx — /hospitals
 * --------------------------------------
 * Split admin behaviour:
 *   system_admin   → sees ALL hospitals (read-only) + can ADD new hospitals
 *   hospital_admin → sees ONLY their hospital (editable resources)
 */

import React, { useState, useMemo } from "react";
import {
  Container, Row, Col, Card, Button, Badge,
  Modal, Form, ProgressBar, InputGroup, Spinner
} from "react-bootstrap";
import {
  FiSearch, FiEdit2, FiHeart, FiAlertCircle,
  FiDroplet, FiUsers, FiMapPin, FiClock,
  FiCheckCircle, FiX, FiLock, FiPlus,
  FiPhone, FiMail
} from "react-icons/fi";
import { toast } from "react-toastify";
import AppNavbar from "../components/common/Navbar";
import Sidebar   from "../components/common/Sidebar";
import { HOSPITALS } from "../data/mockData";
import { useAuth } from "../context/AuthContext";

// ─────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────
const capacityColor   = (a,t) => !t?"#9ca3af":(a/t)*100>50?"#16a34a":(a/t)*100>20?"#d97706":"#dc2626";
const capacityVariant = (a,t) => !t?"secondary":(a/t)*100>50?"success":(a/t)*100>20?"warning":"danger";
const formatUpdated   = (iso) => new Date(iso).toLocaleString("en-KE",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"});

const BLOOD_GROUPS = ["A+","A-","B+","B-","AB+","AB-","O+","O-"];
const LEVELS       = ["Level 2","Level 3","Level 4","Level 5","Level 6"];
const COUNTIES     = ["Nairobi","Kiambu","Machakos","Kajiado","Murang'a","Kirinyaga","Nyeri"];

// ─────────────────────────────────────────
// CAPACITY BAR
// ─────────────────────────────────────────
const CapacityBar = ({ label, available, total }) => {
  const pct = total ? Math.round((available/total)*100) : 0;
  const color = capacityColor(available,total);
  return (
    <div style={{ marginBottom:10 }}>
      <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}>
        <span style={st.capLabel}>{label}</span>
        <span style={{ ...st.capValue, color }}>{available} / {total}<span style={st.capPct}> ({pct}%)</span></span>
      </div>
      <ProgressBar now={pct} variant={capacityVariant(available,total)} style={{ height:6, borderRadius:10 }}/>
    </div>
  );
};

// ─────────────────────────────────────────
// BLOOD SUMMARY
// ─────────────────────────────────────────
const BloodSummary = ({ blood }) => (
  <div style={st.bloodGrid}>
    {BLOOD_GROUPS.map((g) => {
      const units = blood[g]??0;
      const low   = units < 5;
      return (
        <div key={g} style={{ ...st.bloodChip, backgroundColor:low?"#fef2f2":"#f0f9f6", border:`1px solid ${low?"#fecaca":"#bbf7d0"}` }}>
          <span style={{ ...st.bloodGroup, color:low?"#dc2626":"#166534" }}>{g}</span>
          <span style={{ ...st.bloodUnits, color:low?"#dc2626":"#166534" }}>{units}</span>
        </div>
      );
    })}
  </div>
);

// ─────────────────────────────────────────
// HOSPITAL CARD
// ─────────────────────────────────────────
const HospitalCard = ({ hospital, onEdit, canEdit, readOnly }) => {
  const isCritical = (hospital.beds.available/hospital.beds.total)<0.2 || (hospital.icu.available/hospital.icu.total)<0.2;
  return (
    <Card style={{ ...st.hCard, borderTop:`3px solid ${isCritical?"#dc2626":"#2563a8"}` }}>
      <Card.Body style={{ padding:"18px 20px" }}>
        <div style={st.cardHead}>
          <div style={{ flex:1 }}>
            <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
              <h6 style={st.hName}>{hospital.name}</h6>
              {isCritical && <Badge bg="danger" style={{ fontSize:"0.68rem" }}>Critical</Badge>}
              {readOnly   && <Badge bg="secondary" style={{ fontSize:"0.68rem" }}><FiLock size={9} style={{marginRight:3}}/>Read Only</Badge>}
            </div>
            <div style={st.hMeta}>
              <FiMapPin size={11} style={{ marginRight:3 }}/>{hospital.county} · {hospital.constituency}
              <Badge bg="secondary" style={{ ...st.levelBadge, marginLeft:8 }}>{hospital.level}</Badge>
            </div>
            <div style={{ ...st.hMeta, marginTop:3 }}>
              <FiPhone size={11} style={{ marginRight:3 }}/>{hospital.phone}
            </div>
          </div>
          {canEdit && (
            <Button variant="outline-primary" size="sm" style={st.editBtn}
              onClick={() => onEdit(hospital)} className="d-flex align-items-center gap-1">
              <FiEdit2 size={13}/> Edit
            </Button>
          )}
        </div>

        <div style={st.capacitySection}>
          <CapacityBar label="Beds" available={hospital.beds.available} total={hospital.beds.total}/>
          <CapacityBar label="ICU"  available={hospital.icu.available}  total={hospital.icu.total} />
        </div>

        <p style={st.sectionLabel}><FiDroplet size={11} style={{marginRight:4}}/>Blood Inventory</p>
        <BloodSummary blood={hospital.blood}/>

        <p style={{ ...st.sectionLabel, marginTop:10 }}><FiUsers size={11} style={{marginRight:4}}/>Specialists</p>
        <div style={st.specList}>
          {hospital.specialists.slice(0,3).map((sp) => <span key={sp} style={st.specChip}>{sp}</span>)}
          {hospital.specialists.length > 3 && <span style={st.specMore}>+{hospital.specialists.length-3} more</span>}
        </div>

        <div style={st.cardFooter}>
          <FiClock size={11} style={{marginRight:4}}/>Updated {formatUpdated(hospital.lastUpdated)}
        </div>
      </Card.Body>
    </Card>
  );
};

// ─────────────────────────────────────────
// ADD HOSPITAL MODAL — system_admin only
// ─────────────────────────────────────────
const AddHospitalModal = ({ onClose, onAdd }) => {
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: "", county: "", constituency: "", level: "Level 4",
    phone: "", email: "", lat: "", lng: "",
  });
  const [errors, setErrors] = useState({});

  const set = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim())         e.name         = "Hospital name is required.";
    if (!form.county)              e.county        = "County is required.";
    if (!form.constituency.trim()) e.constituency  = "Constituency is required.";
    if (!form.level)               e.level         = "Level is required.";
    if (!form.phone.trim())        e.phone         = "Phone number is required.";
    if (!form.lat || isNaN(form.lat)) e.lat        = "Valid latitude required (e.g. -1.2921).";
    if (!form.lng || isNaN(form.lng)) e.lng        = "Valid longitude required (e.g. 36.8219).";
    return e;
  };

  const handleAdd = async () => {
    const e = validate();
    if (Object.keys(e).length > 0) { setErrors(e); return; }
    setLoading(true);
    try {
      // API INTEGRATION: await api.post("/hospitals/", form);
      await new Promise((r) => setTimeout(r, 1400));
      const newHospital = {
        id:           Date.now(),
        name:         form.name.trim(),
        county:       form.county,
        constituency: form.constituency.trim(),
        level:        form.level,
        phone:        form.phone.trim(),
        email:        form.email.trim(),
        lat:          parseFloat(form.lat),
        lng:          parseFloat(form.lng),
        beds:         { total: 0, available: 0 },
        icu:          { total: 0, available: 0 },
        blood:        { "A+":0,"A-":0,"B+":0,"B-":0,"AB+":0,"AB-":0,"O+":0,"O-":0 },
        specialists:  [],
        lastUpdated:  new Date().toISOString(),
      };
      onAdd(newHospital);
      toast.success(`${form.name} registered successfully! The hospital admin can now update resources.`);
      onClose();
    } catch {
      toast.error("Failed to register hospital. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const FieldErr = ({ field }) => errors[field]
    ? <p style={st.fieldErr}><FiAlertCircle size={11}/> {errors[field]}</p>
    : null;

  return (
    <Modal show onHide={onClose} size="lg" centered scrollable>
      <Modal.Header closeButton style={st.modalHeader}>
        <Modal.Title style={st.modalTitle}>
          <FiPlus size={16} style={{ marginRight:8 }}/>Register New Hospital
        </Modal.Title>
      </Modal.Header>

      <Modal.Body style={{ padding:24 }}>
        {/* Info banner */}
        <div style={st.infoBanner}>
          <FiAlertCircle size={14} style={{ marginRight:8, flexShrink:0 }}/>
          <span>
            You are registering this hospital with the MOH system. Resource details (beds, ICU, blood)
            will be set to zero — the assigned Hospital Admin will update them after registration.
          </span>
        </div>

        <h6 style={st.modalSection}>Hospital Information</h6>
        <Row className="g-3 mb-4">
          <Col xs={12}>
            <Form.Label style={st.label}>Hospital Name <span style={st.req}>*</span></Form.Label>
            <Form.Control style={st.input} placeholder="e.g. Gatundu Level 5 Hospital"
              value={form.name} onChange={(e) => set("name", e.target.value)} isInvalid={!!errors.name}/>
            <FieldErr field="name"/>
          </Col>
          <Col xs={12} md={4}>
            <Form.Label style={st.label}>County <span style={st.req}>*</span></Form.Label>
            <Form.Select style={st.input} value={form.county} onChange={(e) => set("county", e.target.value)} isInvalid={!!errors.county}>
              <option value="">Select county</option>
              {COUNTIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </Form.Select>
            <FieldErr field="county"/>
          </Col>
          <Col xs={12} md={4}>
            <Form.Label style={st.label}>Constituency <span style={st.req}>*</span></Form.Label>
            <Form.Control style={st.input} placeholder="e.g. Gatundu North"
              value={form.constituency} onChange={(e) => set("constituency", e.target.value)} isInvalid={!!errors.constituency}/>
            <FieldErr field="constituency"/>
          </Col>
          <Col xs={12} md={4}>
            <Form.Label style={st.label}>Facility Level <span style={st.req}>*</span></Form.Label>
            <Form.Select style={st.input} value={form.level} onChange={(e) => set("level", e.target.value)}>
              {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
            </Form.Select>
          </Col>
        </Row>

        <h6 style={st.modalSection}>Contact Details</h6>
        <Row className="g-3 mb-4">
          <Col xs={12} md={6}>
            <Form.Label style={st.label}>Phone Number <span style={st.req}>*</span></Form.Label>
            <InputGroup>
              <InputGroup.Text style={st.inputAddon}><FiPhone size={13}/></InputGroup.Text>
              <Form.Control style={{ ...st.input, borderLeft:"none" }} placeholder="+254 20 1234567"
                value={form.phone} onChange={(e) => set("phone", e.target.value)} isInvalid={!!errors.phone}/>
            </InputGroup>
            <FieldErr field="phone"/>
          </Col>
          <Col xs={12} md={6}>
            <Form.Label style={st.label}>Email Address</Form.Label>
            <InputGroup>
              <InputGroup.Text style={st.inputAddon}><FiMail size={13}/></InputGroup.Text>
              <Form.Control style={{ ...st.input, borderLeft:"none" }} placeholder="hospital@health.go.ke"
                value={form.email} onChange={(e) => set("email", e.target.value)}/>
            </InputGroup>
          </Col>
        </Row>

        <h6 style={st.modalSection}>GPS Coordinates</h6>
        <Row className="g-3">
          <Col xs={12} md={6}>
            <Form.Label style={st.label}>Latitude <span style={st.req}>*</span></Form.Label>
            <Form.Control style={st.input} placeholder="e.g. -1.2921"
              value={form.lat} onChange={(e) => set("lat", e.target.value)} isInvalid={!!errors.lat}/>
            <FieldErr field="lat"/>
          </Col>
          <Col xs={12} md={6}>
            <Form.Label style={st.label}>Longitude <span style={st.req}>*</span></Form.Label>
            <Form.Control style={st.input} placeholder="e.g. 36.8219"
              value={form.lng} onChange={(e) => set("lng", e.target.value)} isInvalid={!!errors.lng}/>
            <FieldErr field="lng"/>
          </Col>
          <Col xs={12}>
            <p style={{ fontSize:"0.75rem", color:"#9ca3af", margin:0 }}>
              💡 Tip: Find GPS coordinates by right-clicking the hospital location on Google Maps.
            </p>
          </Col>
        </Row>
      </Modal.Body>

      <Modal.Footer style={st.modalFooter}>
        <Button variant="outline-secondary" style={st.cancelBtn} onClick={onClose}>Cancel</Button>
        <Button style={st.saveBtn} onClick={handleAdd} disabled={loading}
          className="d-flex align-items-center gap-2">
          {loading
            ? <><Spinner as="span" animation="border" size="sm"/>Registering...</>
            : <><FiCheckCircle size={15}/>Register Hospital</>
          }
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

// ─────────────────────────────────────────
// EDIT RESOURCES MODAL — hospital_admin only
// ─────────────────────────────────────────
const EditModal = ({ hospital, onClose, onSave }) => {
  const [form,    setForm]    = useState({ ...hospital });
  const [loading, setLoading] = useState(false);
  const [newSpec, setNewSpec] = useState("");

  const setNested = (path, value) => {
    const [parent, child] = path.split(".");
    setForm((prev) => ({ ...prev, [parent]: { ...prev[parent], [child]: Number(value)||0 } }));
  };
  const setBlood = (group, value) => setForm((prev) => ({ ...prev, blood: { ...prev.blood, [group]: Number(value)||0 } }));
  const addSpec  = () => {
    const t = newSpec.trim();
    if (!t) return;
    if (form.specialists.includes(t)) { toast.warning("Already listed."); return; }
    setForm((prev) => ({ ...prev, specialists: [...prev.specialists, t] }));
    setNewSpec("");
  };
  const removeSpec = (sp) => setForm((prev) => ({ ...prev, specialists: prev.specialists.filter((s) => s!==sp) }));

  const handleSave = async () => {
    if (form.beds.available > form.beds.total) { toast.error("Available beds cannot exceed total."); return; }
    if (form.icu.available  > form.icu.total)  { toast.error("Available ICU cannot exceed total."); return; }
    setLoading(true);
    try {
      // API INTEGRATION: await api.patch(`/hospitals/${form.id}/`, form);
      await new Promise((r) => setTimeout(r, 1200));
      onSave({ ...form, lastUpdated: new Date().toISOString() });
      toast.success(`${form.name} updated successfully!`);
      onClose();
    } catch { toast.error("Failed to save. Try again."); }
    finally  { setLoading(false); }
  };

  return (
    <Modal show onHide={onClose} size="lg" centered scrollable>
      <Modal.Header closeButton style={st.modalHeader}>
        <Modal.Title style={st.modalTitle}><FiEdit2 size={16} style={{marginRight:8}}/>Edit Resources — {hospital.name}</Modal.Title>
      </Modal.Header>
      <Modal.Body style={{ padding:24 }}>
        <h6 style={st.modalSection}><FiHeart size={14} style={{marginRight:6}}/>Bed Capacity</h6>
        <Row className="g-3 mb-4">
          <Col xs={6}><Form.Label style={st.label}>Total Beds</Form.Label><Form.Control type="number" min={0} style={st.input} value={form.beds.total} onChange={(e) => setNested("beds.total",e.target.value)}/></Col>
          <Col xs={6}><Form.Label style={st.label}>Available Beds</Form.Label><Form.Control type="number" min={0} style={st.input} value={form.beds.available} onChange={(e) => setNested("beds.available",e.target.value)}/></Col>
        </Row>
        <h6 style={st.modalSection}><FiAlertCircle size={14} style={{marginRight:6}}/>ICU Capacity</h6>
        <Row className="g-3 mb-4">
          <Col xs={6}><Form.Label style={st.label}>Total ICU</Form.Label><Form.Control type="number" min={0} style={st.input} value={form.icu.total} onChange={(e) => setNested("icu.total",e.target.value)}/></Col>
          <Col xs={6}><Form.Label style={st.label}>Available ICU</Form.Label><Form.Control type="number" min={0} style={st.input} value={form.icu.available} onChange={(e) => setNested("icu.available",e.target.value)}/></Col>
        </Row>
        <h6 style={st.modalSection}><FiDroplet size={14} style={{marginRight:6}}/>Blood Inventory (units)</h6>
        <Row className="g-2 mb-4">
          {BLOOD_GROUPS.map((g) => (
            <Col xs={6} sm={3} key={g}>
              <Form.Label style={st.label}>{g}</Form.Label>
              <Form.Control type="number" min={0} style={st.input} value={form.blood[g]??0} onChange={(e) => setBlood(g,e.target.value)}/>
            </Col>
          ))}
        </Row>
        <h6 style={st.modalSection}><FiUsers size={14} style={{marginRight:6}}/>Specialists</h6>
        <div style={st.specEditList}>
          {form.specialists.map((sp) => (
            <span key={sp} style={st.specEditChip}>
              {sp}<button style={st.removeSpec} onClick={() => removeSpec(sp)}><FiX size={11}/></button>
            </span>
          ))}
        </div>
        <InputGroup style={{ marginTop:10 }}>
          <Form.Control placeholder="Add specialist..." value={newSpec} style={{ fontSize:"0.88rem", borderColor:"#e5e7eb" }} onChange={(e) => setNewSpec(e.target.value)} onKeyDown={(e) => e.key==="Enter"&&(e.preventDefault(),addSpec())}/>
          <Button variant="outline-primary" style={{ fontSize:"0.85rem" }} onClick={addSpec}>Add</Button>
        </InputGroup>
      </Modal.Body>
      <Modal.Footer style={st.modalFooter}>
        <Button variant="outline-secondary" style={st.cancelBtn} onClick={onClose}>Cancel</Button>
        <Button style={st.saveBtn} onClick={handleSave} disabled={loading} className="d-flex align-items-center gap-2">
          {loading?<><Spinner as="span" animation="border" size="sm"/>Saving...</>:<><FiCheckCircle size={15}/>Save Changes</>}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

// ─────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────
const HospitalManagement = () => {
  const { isSystemAdmin, isHospitalAdmin, getHospitalId, canEditHospital } = useAuth();

  const scopedHospitals = useMemo(() => {
    if (isHospitalAdmin()) return HOSPITALS.filter((h) => h.id === getHospitalId());
    return HOSPITALS;
  }, []);

  const [hospitals,    setHospitals]    = useState(scopedHospitals);
  const [search,       setSearch]       = useState("");
  const [filterLevel,  setFilterLevel]  = useState("");
  const [filterCounty, setFilterCounty] = useState("");
  const [editHospital, setEditHospital] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);

  const stats = useMemo(() => ({
    total:     hospitals.length,
    totalBeds: hospitals.reduce((a,h) => a+h.beds.total,0),
    totalICU:  hospitals.reduce((a,h) => a+h.icu.total,0),
    availBeds: hospitals.reduce((a,h) => a+h.beds.available,0),
    availICU:  hospitals.reduce((a,h) => a+h.icu.available,0),
    critical:  hospitals.filter((h) => (h.beds.available/h.beds.total)<0.2||(h.icu.available/h.icu.total)<0.2).length,
  }), [hospitals]);

  const filtered = useMemo(() => hospitals.filter((h) => {
    const matchSearch  = h.name.toLowerCase().includes(search.toLowerCase()) || h.county.toLowerCase().includes(search.toLowerCase());
    const matchLevel   = !filterLevel  || h.level  === filterLevel;
    const matchCounty  = !filterCounty || h.county === filterCounty;
    return matchSearch && matchLevel && matchCounty;
  }), [hospitals, search, filterLevel, filterCounty]);

  const handleSave = (updated) => setHospitals((prev) => prev.map((h) => h.id===updated.id ? updated : h));
  const handleAdd  = (newH)    => setHospitals((prev) => [...prev, newH]);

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
                  {isSystemAdmin() ? "Hospital Management" : "My Hospital"}
                </h2>
                <p style={st.pageSubtitle}>
                  {isSystemAdmin()
                    ? "Register new facilities and monitor all hospitals — read-only on resources."
                    : "Manage your hospital's resources — beds, ICU, blood and specialists."}
                </p>
              </div>
              <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                {isSystemAdmin() && (
                  <>
                    <Badge style={st.readOnlyBadge}><FiLock size={11} style={{marginRight:4}}/>Read Only</Badge>
                    <Button style={st.addBtn} onClick={() => setShowAddModal(true)}
                      className="d-flex align-items-center gap-2">
                      <FiPlus size={15}/> Add Hospital
                    </Button>
                  </>
                )}
              </div>
            </div>

            {/* Stats — system_admin only */}
            {isSystemAdmin() && (
              <Row className="g-3 mb-4">
                {[
                  { label:"Total Hospitals",   value:stats.total,                                color:"#2563a8", bg:"#eaf0fb", icon:<FiHeart/> },
                  { label:"Beds Available",     value:`${stats.availBeds} / ${stats.totalBeds}`, color:"#0e9f8e", bg:"#e6f7f5", icon:<FiHeart/> },
                  { label:"ICU Available",      value:`${stats.availICU} / ${stats.totalICU}`,   color:"#d97706", bg:"#fef3e2", icon:<FiAlertCircle/> },
                  { label:"Critical Capacity",  value:stats.critical,                            color:"#dc2626", bg:"#fef2f2", icon:<FiAlertCircle/> },
                ].map((s,i) => (
                  <Col xs={6} md={3} key={i}>
                    <Card style={{ ...st.statCard, borderTop:`3px solid ${s.color}` }}>
                      <Card.Body style={st.statBody}>
                        <div style={{ ...st.statIcon, color:s.color, backgroundColor:s.bg }}>{s.icon}</div>
                        <div>
                          <p style={st.statLabel}>{s.label}</p>
                          <p style={{ ...st.statValue, color:s.color }}>{s.value}</p>
                        </div>
                      </Card.Body>
                    </Card>
                  </Col>
                ))}
              </Row>
            )}

            {/* Search + filters — system_admin only */}
            {isSystemAdmin() && (
              <Card style={st.filterCard} className="mb-4">
                <Card.Body style={{ padding:"14px 18px" }}>
                  <Row className="g-2 align-items-center">
                    <Col xs={12} md={5}>
                      <InputGroup>
                        <InputGroup.Text style={st.searchIcon}><FiSearch size={15}/></InputGroup.Text>
                        <Form.Control placeholder="Search by name or county..." value={search} onChange={(e) => setSearch(e.target.value)} style={st.searchInput}/>
                      </InputGroup>
                    </Col>
                    <Col xs={6} md={3}>
                      <Form.Select style={st.filterSelect} value={filterLevel} onChange={(e) => setFilterLevel(e.target.value)}>
                        <option value="">All Levels</option>
                        {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                      </Form.Select>
                    </Col>
                    <Col xs={6} md={3}>
                      <Form.Select style={st.filterSelect} value={filterCounty} onChange={(e) => setFilterCounty(e.target.value)}>
                        <option value="">All Counties</option>
                        {COUNTIES.map((c) => <option key={c} value={c}>{c}</option>)}
                      </Form.Select>
                    </Col>
                    <Col xs={12} md={1} className="text-end">
                      <Button variant="outline-secondary" size="sm" style={st.clearBtn}
                        onClick={() => { setSearch(""); setFilterLevel(""); setFilterCounty(""); }}>
                        Clear
                      </Button>
                    </Col>
                  </Row>
                </Card.Body>
              </Card>
            )}

            {isSystemAdmin() && (
              <p style={st.resultCount}>Showing <strong>{filtered.length}</strong> of {hospitals.length} hospitals</p>
            )}

            {/* Hospital cards */}
            <Row className="g-3">
              {filtered.map((h) => (
                <Col xs={12} md={isHospitalAdmin()?12:6} xl={isHospitalAdmin()?12:4} key={h.id}>
                  <HospitalCard
                    hospital={h}
                    onEdit={setEditHospital}
                    canEdit={canEditHospital(h.id)}
                    readOnly={isSystemAdmin()}
                  />
                </Col>
              ))}
            </Row>

          </Container>
        </main>
      </div>

      {showAddModal && (
        <AddHospitalModal onClose={() => setShowAddModal(false)} onAdd={handleAdd}/>
      )}
      {editHospital && (
        <EditModal hospital={editHospital} onClose={() => setEditHospital(null)} onSave={handleSave}/>
      )}
    </div>
  );
};

// ─────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────
const st = {
  appWrapper:    { display:"flex", flexDirection:"column", minHeight:"100vh", backgroundColor:"#f0f4f8" },
  bodyWrapper:   { display:"flex", flex:1 },
  mainContent:   { flex:1, padding:"28px 24px", marginLeft:"240px", backgroundColor:"#f0f4f8" },
  pageHeader:    { display:"flex", alignItems:"flex-start", justifyContent:"space-between", flexWrap:"wrap", gap:12, marginBottom:24, paddingBottom:16, borderBottom:"1px solid #e5e7eb" },
  pageTitle:     { fontSize:"1.4rem", fontWeight:700, color:"#1f2937", marginBottom:2 },
  pageSubtitle:  { fontSize:"0.87rem", color:"#6b7280", margin:0 },
  readOnlyBadge: { backgroundColor:"#f3f4f6", color:"#6b7280", border:"1px solid #e5e7eb", fontSize:"0.78rem", padding:"6px 12px", borderRadius:20, display:"flex", alignItems:"center" },
  addBtn:        { height:40, fontSize:"0.88rem", fontWeight:600, borderRadius:8, backgroundColor:"#2563a8", border:"none", padding:"0 16px" },
  statCard:      { border:"1px solid #e5e7eb", borderRadius:10, boxShadow:"0 1px 4px rgba(0,0,0,0.05)", backgroundColor:"#fff" },
  statBody:      { display:"flex", alignItems:"center", gap:14, padding:"16px 18px" },
  statIcon:      { width:42, height:42, borderRadius:10, display:"flex", alignItems:"center", justifyContent:"center", fontSize:"1.1rem", flexShrink:0 },
  statLabel:     { fontSize:"0.74rem", color:"#6b7280", fontWeight:600, textTransform:"uppercase", letterSpacing:"0.04em", margin:0 },
  statValue:     { fontSize:"1.3rem", fontWeight:700, margin:0, marginTop:1 },
  filterCard:    { border:"1px solid #e5e7eb", borderRadius:10, boxShadow:"0 1px 4px rgba(0,0,0,0.05)", backgroundColor:"#fff" },
  searchIcon:    { backgroundColor:"#f8fafc", borderColor:"#e5e7eb", color:"#9ca3af" },
  searchInput:   { fontSize:"0.88rem", borderColor:"#e5e7eb", height:38 },
  filterSelect:  { fontSize:"0.88rem", borderColor:"#e5e7eb", height:38, borderRadius:7 },
  clearBtn:      { fontSize:"0.8rem", borderRadius:7, borderColor:"#e5e7eb", color:"#6b7280" },
  resultCount:   { fontSize:"0.83rem", color:"#6b7280", marginBottom:12 },
  hCard:         { border:"1px solid #e5e7eb", borderRadius:12, boxShadow:"0 1px 4px rgba(0,0,0,0.06)", backgroundColor:"#fff", height:"100%" },
  cardHead:      { display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:14 },
  hName:         { fontSize:"0.95rem", fontWeight:700, color:"#1f2937", margin:0, lineHeight:1.3 },
  hMeta:         { fontSize:"0.77rem", color:"#9ca3af", marginTop:4, display:"flex", alignItems:"center", flexWrap:"wrap" },
  levelBadge:    { fontSize:"0.68rem", padding:"2px 8px", backgroundColor:"#e5e7eb", color:"#374151" },
  editBtn:       { fontSize:"0.78rem", borderRadius:7, padding:"4px 10px", flexShrink:0 },
  capacitySection:{ marginBottom:12 },
  capLabel:      { fontSize:"0.75rem", fontWeight:600, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.03em" },
  capValue:      { fontSize:"0.78rem", fontWeight:700 },
  capPct:        { fontWeight:400, color:"#9ca3af" },
  sectionLabel:  { fontSize:"0.73rem", fontWeight:600, color:"#9ca3af", textTransform:"uppercase", letterSpacing:"0.04em", margin:"0 0 6px 0" },
  bloodGrid:     { display:"flex", flexWrap:"wrap", gap:4 },
  bloodChip:     { borderRadius:6, padding:"3px 7px", textAlign:"center", minWidth:36 },
  bloodGroup:    { display:"block", fontSize:"0.68rem", fontWeight:700 },
  bloodUnits:    { display:"block", fontSize:"0.8rem", fontWeight:700 },
  specList:      { display:"flex", flexWrap:"wrap", gap:4 },
  specChip:      { fontSize:"0.72rem", backgroundColor:"#eaf0fb", color:"#2563a8", padding:"2px 8px", borderRadius:20, fontWeight:500, border:"1px solid #d1dce8" },
  specMore:      { fontSize:"0.72rem", color:"#9ca3af", padding:"2px 6px", fontStyle:"italic" },
  cardFooter:    { fontSize:"0.72rem", color:"#9ca3af", marginTop:12, display:"flex", alignItems:"center" },
  modalHeader:   { borderBottom:"1px solid #e5e7eb", padding:"16px 24px" },
  modalTitle:    { fontSize:"1rem", fontWeight:600, color:"#1f2937", display:"flex", alignItems:"center" },
  modalSection:  { fontSize:"0.85rem", fontWeight:600, color:"#374151", marginBottom:12, paddingBottom:8, borderBottom:"1px solid #f3f4f6", display:"flex", alignItems:"center" },
  modalFooter:   { borderTop:"1px solid #e5e7eb", padding:"12px 20px", display:"flex", justifyContent:"flex-end", gap:8 },
  label:         { fontSize:"0.77rem", fontWeight:600, color:"#374151", textTransform:"uppercase", letterSpacing:"0.04em", marginBottom:5, display:"block" },
  req:           { color:"#dc2626" },
  input:         { fontSize:"0.9rem", borderColor:"#e5e7eb", borderRadius:8, height:42 },
  inputAddon:    { backgroundColor:"#f8fafc", borderColor:"#e5e7eb", color:"#9ca3af" },
  fieldErr:      { fontSize:"0.76rem", color:"#dc2626", marginTop:4, marginBottom:0, display:"flex", alignItems:"center", gap:4 },
  infoBanner:    { display:"flex", alignItems:"flex-start", backgroundColor:"#fffbeb", border:"1px solid #fde68a", borderRadius:8, padding:"12px 14px", marginBottom:20, fontSize:"0.83rem", color:"#92400e", lineHeight:1.5 },
  specEditList:  { display:"flex", flexWrap:"wrap", gap:6 },
  specEditChip:  { fontSize:"0.8rem", backgroundColor:"#eaf0fb", color:"#2563a8", padding:"4px 10px", borderRadius:20, fontWeight:500, border:"1px solid #d1dce8", display:"flex", alignItems:"center", gap:6 },
  removeSpec:    { background:"none", border:"none", padding:0, cursor:"pointer", color:"#9ca3af", display:"flex", alignItems:"center" },
  cancelBtn:     { fontSize:"0.85rem", borderRadius:8, borderColor:"#e5e7eb", color:"#6b7280" },
  saveBtn:       { height:40, fontSize:"0.9rem", fontWeight:600, borderRadius:8, backgroundColor:"#2563a8", border:"none", padding:"0 20px" },
};

export default HospitalManagement;
