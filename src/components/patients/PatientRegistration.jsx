/**
 * PatientRegistration.jsx — AfyaLink AI
 * ----------------------------------------
 * Full patient registration form with:
 *  - Personal details (Name, DOB, Gender, Blood Group, Phone, Email, Emergency Contact)
 *  - Vital signs (Heart Rate, Blood Pressure, SpO2, Temperature)
 *  - Symptoms textarea
 *  - React Hook Form validation
 *  - Toast notifications on success/error
 *  - Mock submit (replace with api.post("/patients/") later)
 *
 * File: src/components/patients/PatientRegistration.jsx
 */

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import {
  Container, Row, Col, Card, Form,
  Button, Spinner, Badge
} from "react-bootstrap";
import { toast } from "react-toastify";
import {
  FiUser, FiPhone, FiMail, FiHeart,
  FiThermometer, FiActivity, FiAlertCircle,
  FiCheckCircle, FiUserPlus, FiClipboard
} from "react-icons/fi";
import AppNavbar from "../common/Navbar";
import Sidebar from "../common/Sidebar";
import { useAuth } from "../../context/AuthContext";

// ─────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────
const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Unknown"];
const GENDERS = ["Male", "Female", "Other", "Prefer not to say"];
const SEVERITY_LEVELS = ["Low", "Medium", "High", "Critical"];

// ─────────────────────────────────────────
// SECTION HEADER — reusable styled heading
// ─────────────────────────────────────────
const SectionHeader = ({ icon, title, subtitle }) => (
  <div style={styles.sectionHeader}>
    <div style={styles.sectionIconWrap}>{icon}</div>
    <div>
      <h6 style={styles.sectionTitle}>{title}</h6>
      {subtitle && <p style={styles.sectionSubtitle}>{subtitle}</p>}
    </div>
  </div>
);

// ─────────────────────────────────────────
// FIELD ERROR MESSAGE
// ─────────────────────────────────────────
const FieldError = ({ message }) =>
  message ? <p style={styles.fieldError}><FiAlertCircle size={12} /> {message}</p> : null;

// ─────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────
const PatientRegistration = () => {
  const { isStaff } = useAuth();
  const [loading, setLoading] = useState(false);

  // Only staff can register patients
  if (!isStaff()) {
    return (
      <div style={styles.appWrapper}>
        <AppNavbar />
        <div style={styles.bodyWrapper}>
          <Sidebar />
          <main style={styles.mainContent}>
            <div style={{ textAlign:"center", padding:"80px 20px" }}>
              <FiAlertCircle size={48} color="#d97706" style={{ marginBottom:16 }}/>
              <h4 style={{ color:"#1f2937" }}>Access Restricted</h4>
              <p style={{ color:"#6b7280" }}>Only Hospital Staff can register patients.</p>
            </div>
          </main>
        </div>
      </div>
    );
  }
  const [submitted, setSubmitted] = useState(false);
  const [patientId, setPatientId] = useState(null);

  // React Hook Form setup
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      fullName: "",
      dob: "",
      gender: "",
      bloodGroup: "",
      phone: "",
      email: "",
      emergencyName: "",
      emergencyPhone: "",
      emergencyRelation: "",
      heartRate: "",
      systolic: "",
      diastolic: "",
      oxygenSat: "",
      temperature: "",
      severity: "",
      symptoms: "",
      allergies: "",
      currentMedications: "",
    },
  });

  /**
   * onSubmit — called when form passes validation
   * Replace the setTimeout mock with: await api.post("/patients/", data)
   */
  const onSubmit = async (data) => {
    setLoading(true);
    try {
      // ── MOCK: simulate API call ──
      await new Promise((res) => setTimeout(res, 1500));

      // Generate a mock patient ID
      const mockId = `PAT-${Date.now().toString().slice(-6)}`;
      setPatientId(mockId);
      setSubmitted(true);

      toast.success(`Patient registered successfully! ID: ${mockId}`, {
        autoClose: 6000,
      });

      console.log("Patient data to send to backend:", {
        ...data,
        bloodPressure: `${data.systolic}/${data.diastolic}`,
        registeredAt: new Date().toISOString(),
      });

    } catch (err) {
      toast.error("Registration failed. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  /** Reset form for a new patient */
  const handleNewPatient = () => {
    reset();
    setSubmitted(false);
    setPatientId(null);
  };

  // ── SUCCESS SCREEN ──
  if (submitted) {
    return (
      <div style={styles.appWrapper}>
        <AppNavbar />
        <div style={styles.bodyWrapper}>
          <Sidebar />
          <main style={styles.mainContent}>
            <Container fluid>
              <div style={styles.successWrapper}>
                <div style={styles.successCard}>
                  <div style={styles.successIconWrap}>
                    <FiCheckCircle size={48} color="#16a34a" />
                  </div>
                  <h3 style={styles.successTitle}>Patient Registered!</h3>
                  <p style={styles.successSub}>
                    The patient has been successfully added to the system.
                  </p>
                  <div style={styles.patientIdBox}>
                    <p style={styles.patientIdLabel}>Patient ID</p>
                    <p style={styles.patientIdValue}>{patientId}</p>
                  </div>
                  <div style={styles.successActions}>
                    <Button
                      variant="primary"
                      style={styles.successBtn}
                      onClick={handleNewPatient}
                    >
                      <FiUserPlus size={15} className="me-2" />
                      Register Another Patient
                    </Button>
                    <Button
                      variant="outline-secondary"
                      style={styles.successBtnOutline}
                    >
                      <FiClipboard size={15} className="me-2" />
                      Create Referral for this Patient
                    </Button>
                  </div>
                </div>
              </div>
            </Container>
          </main>
        </div>
      </div>
    );
  }

  // ── MAIN FORM ──
  return (
    <div style={styles.appWrapper}>
      <AppNavbar />
      <div style={styles.bodyWrapper}>
        <Sidebar />
        <main style={styles.mainContent}>
          <Container fluid>

            {/* Page header */}
            <div style={styles.pageHeader}>
              <div>
                <h2 style={styles.pageTitle}>Patient Registration</h2>
                <p style={styles.pageSubtitle}>
                  Register a new patient into the AfyaLink system
                </p>
              </div>
              <Badge bg="primary" style={styles.headerBadge}>
                New Patient
              </Badge>
            </div>

            <Form onSubmit={handleSubmit(onSubmit)} noValidate>
              <Row className="g-4">

                {/* ── LEFT COLUMN ── */}
                <Col xs={12} xl={8}>

                  {/* ── SECTION 1: Personal Information ── */}
                  <Card style={styles.card} className="mb-4">
                    <Card.Body style={styles.cardBody}>
                      <SectionHeader
                        icon={<FiUser size={18} />}
                        title="Personal Information"
                        subtitle="Basic details of the patient"
                      />

                      <Row className="g-3 mt-1">

                        {/* Full Name */}
                        <Col xs={12} md={6}>
                          <Form.Group>
                            <Form.Label style={styles.label}>
                              Full Name <span style={styles.required}>*</span>
                            </Form.Label>
                            <Form.Control
                              style={styles.input}
                              placeholder="e.g. James Mwangi"
                              isInvalid={!!errors.fullName}
                              {...register("fullName", {
                                required: "Full name is required",
                                minLength: { value: 3, message: "Name must be at least 3 characters" },
                              })}
                            />
                            <FieldError message={errors.fullName?.message} />
                          </Form.Group>
                        </Col>

                        {/* Date of Birth */}
                        <Col xs={12} md={6}>
                          <Form.Group>
                            <Form.Label style={styles.label}>
                              Date of Birth <span style={styles.required}>*</span>
                            </Form.Label>
                            <Form.Control
                              type="date"
                              style={styles.input}
                              isInvalid={!!errors.dob}
                              {...register("dob", {
                                required: "Date of birth is required",
                                validate: (v) =>
                                  new Date(v) < new Date() || "Date cannot be in the future",
                              })}
                            />
                            <FieldError message={errors.dob?.message} />
                          </Form.Group>
                        </Col>

                        {/* Gender */}
                        <Col xs={12} md={4}>
                          <Form.Group>
                            <Form.Label style={styles.label}>
                              Gender <span style={styles.required}>*</span>
                            </Form.Label>
                            <Form.Select
                              style={styles.input}
                              isInvalid={!!errors.gender}
                              {...register("gender", { required: "Gender is required" })}
                            >
                              <option value="">Select gender</option>
                              {GENDERS.map((g) => (
                                <option key={g} value={g}>{g}</option>
                              ))}
                            </Form.Select>
                            <FieldError message={errors.gender?.message} />
                          </Form.Group>
                        </Col>

                        {/* Blood Group */}
                        <Col xs={12} md={4}>
                          <Form.Group>
                            <Form.Label style={styles.label}>
                              Blood Group <span style={styles.required}>*</span>
                            </Form.Label>
                            <Form.Select
                              style={styles.input}
                              isInvalid={!!errors.bloodGroup}
                              {...register("bloodGroup", { required: "Blood group is required" })}
                            >
                              <option value="">Select blood group</option>
                              {BLOOD_GROUPS.map((b) => (
                                <option key={b} value={b}>{b}</option>
                              ))}
                            </Form.Select>
                            <FieldError message={errors.bloodGroup?.message} />
                          </Form.Group>
                        </Col>

                        {/* Phone */}
                        <Col xs={12} md={4}>
                          <Form.Group>
                            <Form.Label style={styles.label}>
                              Phone Number <span style={styles.required}>*</span>
                            </Form.Label>
                            <Form.Control
                              style={styles.input}
                              placeholder="+254 7XX XXX XXX"
                              isInvalid={!!errors.phone}
                              {...register("phone", {
                                required: "Phone number is required",
                                pattern: {
                                  value: /^(\+254|0)[17]\d{8}$/,
                                  message: "Enter a valid Kenyan phone number",
                                },
                              })}
                            />
                            <FieldError message={errors.phone?.message} />
                          </Form.Group>
                        </Col>

                        {/* Email */}
                        <Col xs={12} md={6}>
                          <Form.Group>
                            <Form.Label style={styles.label}>Email Address</Form.Label>
                            <Form.Control
                              type="email"
                              style={styles.input}
                              placeholder="patient@email.com"
                              isInvalid={!!errors.email}
                              {...register("email", {
                                pattern: {
                                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                                  message: "Enter a valid email address",
                                },
                              })}
                            />
                            <FieldError message={errors.email?.message} />
                          </Form.Group>
                        </Col>

                        {/* National ID */}
                        <Col xs={12} md={6}>
                          <Form.Group>
                            <Form.Label style={styles.label}>National ID / Passport</Form.Label>
                            <Form.Control
                              style={styles.input}
                              placeholder="e.g. 12345678"
                              {...register("nationalId")}
                            />
                          </Form.Group>
                        </Col>

                      </Row>
                    </Card.Body>
                  </Card>

                  {/* ── SECTION 2: Emergency Contact ── */}
                  <Card style={styles.card} className="mb-4">
                    <Card.Body style={styles.cardBody}>
                      <SectionHeader
                        icon={<FiPhone size={18} />}
                        title="Emergency Contact"
                        subtitle="Person to notify in case of emergency"
                      />

                      <Row className="g-3 mt-1">
                        <Col xs={12} md={5}>
                          <Form.Group>
                            <Form.Label style={styles.label}>
                              Contact Name <span style={styles.required}>*</span>
                            </Form.Label>
                            <Form.Control
                              style={styles.input}
                              placeholder="Full name"
                              isInvalid={!!errors.emergencyName}
                              {...register("emergencyName", {
                                required: "Emergency contact name is required",
                              })}
                            />
                            <FieldError message={errors.emergencyName?.message} />
                          </Form.Group>
                        </Col>

                        <Col xs={12} md={4}>
                          <Form.Group>
                            <Form.Label style={styles.label}>
                              Contact Phone <span style={styles.required}>*</span>
                            </Form.Label>
                            <Form.Control
                              style={styles.input}
                              placeholder="+254 7XX XXX XXX"
                              isInvalid={!!errors.emergencyPhone}
                              {...register("emergencyPhone", {
                                required: "Emergency phone is required",
                                pattern: {
                                  value: /^(\+254|0)[17]\d{8}$/,
                                  message: "Enter a valid Kenyan phone number",
                                },
                              })}
                            />
                            <FieldError message={errors.emergencyPhone?.message} />
                          </Form.Group>
                        </Col>

                        <Col xs={12} md={3}>
                          <Form.Group>
                            <Form.Label style={styles.label}>Relationship</Form.Label>
                            <Form.Select
                              style={styles.input}
                              {...register("emergencyRelation")}
                            >
                              <option value="">Select</option>
                              {["Spouse", "Parent", "Sibling", "Child", "Friend", "Other"].map((r) => (
                                <option key={r} value={r}>{r}</option>
                              ))}
                            </Form.Select>
                          </Form.Group>
                        </Col>
                      </Row>
                    </Card.Body>
                  </Card>

                  {/* ── SECTION 3: Vital Signs ── */}
                  <Card style={styles.card} className="mb-4">
                    <Card.Body style={styles.cardBody}>
                      <SectionHeader
                        icon={<FiActivity size={18} />}
                        title="Vital Signs"
                        subtitle="Current physiological measurements"
                      />

                      <Row className="g-3 mt-1">

                        {/* Heart Rate */}
                        <Col xs={12} sm={6} md={3}>
                          <Form.Group>
                            <Form.Label style={styles.label}>
                              Heart Rate <span style={styles.required}>*</span>
                            </Form.Label>
                            <div style={styles.vitalInputWrap}>
                              <Form.Control
                                type="number"
                                style={styles.input}
                                placeholder="72"
                                isInvalid={!!errors.heartRate}
                                {...register("heartRate", {
                                  required: "Required",
                                  min: { value: 30, message: "Too low" },
                                  max: { value: 250, message: "Too high" },
                                })}
                              />
                              <span style={styles.vitalUnit}>bpm</span>
                            </div>
                            <FieldError message={errors.heartRate?.message} />
                          </Form.Group>
                        </Col>

                        {/* Blood Pressure */}
                        <Col xs={12} sm={6} md={3}>
                          <Form.Group>
                            <Form.Label style={styles.label}>
                              Blood Pressure <span style={styles.required}>*</span>
                            </Form.Label>
                            <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                              <Form.Control
                                type="number"
                                style={{ ...styles.input, textAlign: "center" }}
                                placeholder="120"
                                isInvalid={!!errors.systolic}
                                {...register("systolic", {
                                  required: "Required",
                                  min: { value: 60, message: "Too low" },
                                  max: { value: 250, message: "Too high" },
                                })}
                              />
                              <span style={styles.bpSeparator}>/</span>
                              <Form.Control
                                type="number"
                                style={{ ...styles.input, textAlign: "center" }}
                                placeholder="80"
                                isInvalid={!!errors.diastolic}
                                {...register("diastolic", {
                                  required: "Required",
                                  min: { value: 40, message: "Too low" },
                                  max: { value: 150, message: "Too high" },
                                })}
                              />
                            </div>
                            <p style={styles.vitalHint}>mmHg (systolic / diastolic)</p>
                            <FieldError message={errors.systolic?.message || errors.diastolic?.message} />
                          </Form.Group>
                        </Col>

                        {/* Oxygen Saturation */}
                        <Col xs={12} sm={6} md={3}>
                          <Form.Group>
                            <Form.Label style={styles.label}>
                              Oxygen Saturation <span style={styles.required}>*</span>
                            </Form.Label>
                            <div style={styles.vitalInputWrap}>
                              <Form.Control
                                type="number"
                                style={styles.input}
                                placeholder="98"
                                isInvalid={!!errors.oxygenSat}
                                {...register("oxygenSat", {
                                  required: "Required",
                                  min: { value: 50, message: "Too low" },
                                  max: { value: 100, message: "Max 100%" },
                                })}
                              />
                              <span style={styles.vitalUnit}>%</span>
                            </div>
                            <FieldError message={errors.oxygenSat?.message} />
                          </Form.Group>
                        </Col>

                        {/* Temperature */}
                        <Col xs={12} sm={6} md={3}>
                          <Form.Group>
                            <Form.Label style={styles.label}>
                              Temperature <span style={styles.required}>*</span>
                            </Form.Label>
                            <div style={styles.vitalInputWrap}>
                              <Form.Control
                                type="number"
                                step="0.1"
                                style={styles.input}
                                placeholder="37.0"
                                isInvalid={!!errors.temperature}
                                {...register("temperature", {
                                  required: "Required",
                                  min: { value: 30, message: "Too low" },
                                  max: { value: 45, message: "Too high" },
                                })}
                              />
                              <span style={styles.vitalUnit}>°C</span>
                            </div>
                            <FieldError message={errors.temperature?.message} />
                          </Form.Group>
                        </Col>

                      </Row>
                    </Card.Body>
                  </Card>

                  {/* ── SECTION 4: Clinical Notes ── */}
                  <Card style={styles.card} className="mb-4">
                    <Card.Body style={styles.cardBody}>
                      <SectionHeader
                        icon={<FiClipboard size={18} />}
                        title="Clinical Notes"
                        subtitle="Symptoms, allergies and current medications"
                      />

                      <Row className="g-3 mt-1">

                        {/* Severity */}
                        <Col xs={12} md={4}>
                          <Form.Group>
                            <Form.Label style={styles.label}>
                              Case Severity <span style={styles.required}>*</span>
                            </Form.Label>
                            <Form.Select
                              style={styles.input}
                              isInvalid={!!errors.severity}
                              {...register("severity", { required: "Severity is required" })}
                            >
                              <option value="">Select severity</option>
                              {SEVERITY_LEVELS.map((s) => (
                                <option key={s} value={s}>{s}</option>
                              ))}
                            </Form.Select>
                            <FieldError message={errors.severity?.message} />
                          </Form.Group>
                        </Col>

                        {/* Allergies */}
                        <Col xs={12} md={8}>
                          <Form.Group>
                            <Form.Label style={styles.label}>Known Allergies</Form.Label>
                            <Form.Control
                              style={styles.input}
                              placeholder="e.g. Penicillin, Peanuts (or 'None known')"
                              {...register("allergies")}
                            />
                          </Form.Group>
                        </Col>

                        {/* Symptoms */}
                        <Col xs={12}>
                          <Form.Group>
                            <Form.Label style={styles.label}>
                              Presenting Symptoms <span style={styles.required}>*</span>
                            </Form.Label>
                            <Form.Control
                              as="textarea"
                              rows={4}
                              style={{ ...styles.input, resize: "vertical" }}
                              placeholder="Describe the patient's current symptoms in detail..."
                              isInvalid={!!errors.symptoms}
                              {...register("symptoms", {
                                required: "Symptoms are required",
                                minLength: {
                                  value: 10,
                                  message: "Please provide at least 10 characters",
                                },
                              })}
                            />
                            <FieldError message={errors.symptoms?.message} />
                          </Form.Group>
                        </Col>

                        {/* Current medications */}
                        <Col xs={12}>
                          <Form.Group>
                            <Form.Label style={styles.label}>Current Medications</Form.Label>
                            <Form.Control
                              as="textarea"
                              rows={2}
                              style={{ ...styles.input, resize: "vertical" }}
                              placeholder="List any medications the patient is currently taking..."
                              {...register("currentMedications")}
                            />
                          </Form.Group>
                        </Col>

                      </Row>
                    </Card.Body>
                  </Card>

                </Col>

                {/* ── RIGHT COLUMN: Summary + Submit ── */}
                <Col xs={12} xl={4}>

                  {/* Registration summary */}
                  <Card style={{ ...styles.card, position: "sticky", top: "80px" }}>
                    <Card.Header style={styles.cardHeader}>
                      Registration Summary
                    </Card.Header>
                    <Card.Body style={styles.cardBody}>
                      <p style={styles.summaryNote}>
                        Please ensure all required fields marked with
                        <span style={styles.required}> * </span>
                        are completed before submitting.
                      </p>

                      <div style={styles.checkList}>
                        {[
                          "Personal information",
                          "Emergency contact",
                          "Vital signs",
                          "Symptoms & severity",
                        ].map((item, i) => (
                          <div key={i} style={styles.checkItem}>
                            <FiCheckCircle size={14} color="#0e9f8e" />
                            <span style={styles.checkText}>{item}</span>
                          </div>
                        ))}
                      </div>

                      <hr style={{ borderColor: "#e5e7eb", margin: "16px 0" }} />

                      {/* Submit button */}
                      <Button
                        type="submit"
                        style={styles.submitBtn}
                        disabled={loading}
                        className="w-100"
                      >
                        {loading ? (
                          <>
                            <Spinner as="span" animation="border" size="sm" className="me-2" />
                            Registering Patient...
                          </>
                        ) : (
                          <>
                            <FiUserPlus size={15} className="me-2" />
                            Register Patient
                          </>
                        )}
                      </Button>

                      {/* Reset button */}
                      <Button
                        type="button"
                        variant="outline-secondary"
                        className="w-100 mt-2"
                        style={styles.resetBtn}
                        onClick={() => reset()}
                        disabled={loading}
                      >
                        Clear Form
                      </Button>

                      <p style={styles.privacyNote}>
                        Patient data is encrypted and stored securely in
                        compliance with Kenya's Data Protection Act 2019.
                      </p>
                    </Card.Body>
                  </Card>

                </Col>
              </Row>
            </Form>
          </Container>
        </main>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────
const styles = {
  appWrapper: {
    display: "flex",
    flexDirection: "column",
    minHeight: "100vh",
    backgroundColor: "#f0f4f8",
  },
  bodyWrapper: {
    display: "flex",
    flex: 1,
  },
  mainContent: {
    flex: 1,
    padding: "28px 24px",
    marginLeft: "240px",
    minHeight: "calc(100vh - 60px)",
    backgroundColor: "#f0f4f8",
  },
  pageHeader: {
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: "24px",
    paddingBottom: "16px",
    borderBottom: "1px solid #e5e7eb",
  },
  pageTitle: {
    fontSize: "1.4rem",
    fontWeight: 700,
    color: "#1f2937",
    marginBottom: "2px",
  },
  pageSubtitle: {
    fontSize: "0.87rem",
    color: "#6b7280",
    margin: 0,
  },
  headerBadge: {
    fontSize: "0.78rem",
    padding: "6px 12px",
    borderRadius: "20px",
  },
  // Cards
  card: {
    border: "1px solid #e5e7eb",
    borderRadius: "12px",
    boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
    backgroundColor: "#ffffff",
  },
  cardBody: {
    padding: "20px 22px",
  },
  cardHeader: {
    backgroundColor: "#f8fafc",
    borderBottom: "1px solid #e5e7eb",
    fontSize: "0.88rem",
    fontWeight: 600,
    color: "#374151",
    padding: "12px 18px",
    borderRadius: "12px 12px 0 0",
  },
  // Section headers
  sectionHeader: {
    display: "flex",
    alignItems: "flex-start",
    gap: "12px",
    marginBottom: "4px",
    paddingBottom: "14px",
    borderBottom: "1px solid #f3f4f6",
  },
  sectionIconWrap: {
    width: "36px",
    height: "36px",
    backgroundColor: "#eaf0fb",
    borderRadius: "8px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "#2563a8",
    flexShrink: 0,
  },
  sectionTitle: {
    fontSize: "0.95rem",
    fontWeight: 600,
    color: "#1f2937",
    margin: 0,
  },
  sectionSubtitle: {
    fontSize: "0.8rem",
    color: "#9ca3af",
    margin: 0,
    marginTop: "2px",
  },
  // Form elements
  label: {
    fontSize: "0.78rem",
    fontWeight: 600,
    color: "#374151",
    textTransform: "uppercase",
    letterSpacing: "0.04em",
    marginBottom: "6px",
  },
  required: {
    color: "#dc2626",
    marginLeft: "2px",
  },
  input: {
    fontSize: "0.9rem",
    borderColor: "#e5e7eb",
    borderRadius: "8px",
    height: "42px",
    color: "#1f2937",
    backgroundColor: "#ffffff",
  },
  fieldError: {
    fontSize: "0.77rem",
    color: "#dc2626",
    marginTop: "4px",
    marginBottom: 0,
    display: "flex",
    alignItems: "center",
    gap: "4px",
  },
  // Vitals
  vitalInputWrap: {
    position: "relative",
  },
  vitalUnit: {
    position: "absolute",
    right: "10px",
    top: "50%",
    transform: "translateY(-50%)",
    fontSize: "0.75rem",
    color: "#9ca3af",
    fontWeight: 600,
    pointerEvents: "none",
  },
  bpSeparator: {
    fontSize: "1.2rem",
    color: "#9ca3af",
    fontWeight: 700,
  },
  vitalHint: {
    fontSize: "0.72rem",
    color: "#9ca3af",
    marginTop: "4px",
    marginBottom: 0,
  },
  // Summary card
  summaryNote: {
    fontSize: "0.83rem",
    color: "#6b7280",
    marginBottom: "14px",
    lineHeight: 1.6,
  },
  checkList: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },
  checkItem: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },
  checkText: {
    fontSize: "0.85rem",
    color: "#374151",
    fontWeight: 500,
  },
  submitBtn: {
    height: "46px",
    fontSize: "0.93rem",
    fontWeight: 600,
    borderRadius: "8px",
    backgroundColor: "#2563a8",
    borderColor: "#2563a8",
    border: "none",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  resetBtn: {
    height: "40px",
    fontSize: "0.85rem",
    borderRadius: "8px",
    borderColor: "#e5e7eb",
    color: "#6b7280",
  },
  privacyNote: {
    fontSize: "0.72rem",
    color: "#9ca3af",
    textAlign: "center",
    marginTop: "14px",
    marginBottom: 0,
    lineHeight: 1.5,
  },
  // Success screen
  successWrapper: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    minHeight: "70vh",
  },
  successCard: {
    backgroundColor: "#ffffff",
    borderRadius: "16px",
    padding: "48px 40px",
    textAlign: "center",
    border: "1px solid #e5e7eb",
    boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
    maxWidth: "460px",
    width: "100%",
  },
  successIconWrap: {
    marginBottom: "20px",
  },
  successTitle: {
    fontSize: "1.5rem",
    fontWeight: 700,
    color: "#1f2937",
    marginBottom: "8px",
  },
  successSub: {
    fontSize: "0.9rem",
    color: "#6b7280",
    marginBottom: "24px",
  },
  patientIdBox: {
    backgroundColor: "#f0f4f8",
    borderRadius: "10px",
    padding: "14px 20px",
    marginBottom: "28px",
    border: "1px solid #e5e7eb",
  },
  patientIdLabel: {
    fontSize: "0.72rem",
    fontWeight: 600,
    color: "#9ca3af",
    textTransform: "uppercase",
    letterSpacing: "0.06em",
    margin: 0,
  },
  patientIdValue: {
    fontSize: "1.5rem",
    fontWeight: 700,
    color: "#2563a8",
    fontFamily: "monospace",
    margin: 0,
    marginTop: "4px",
  },
  successActions: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },
  successBtn: {
    height: "44px",
    fontSize: "0.92rem",
    fontWeight: 600,
    borderRadius: "8px",
    backgroundColor: "#2563a8",
    border: "none",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  successBtnOutline: {
    height: "44px",
    fontSize: "0.88rem",
    borderRadius: "8px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
};

export default PatientRegistration;
