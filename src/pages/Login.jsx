/**
 * Login.jsx — AfyaLink AI Login Page
 * ------------------------------------
 * Updated to support split admin roles.
 * Uses TEST_USERS from mockData.js to simulate Django authentication.
 * Replace the mock login with api.post("/auth/login/") when backend is ready.
 */

import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Container, Row, Col, Card, Form,
  Button, Alert, Spinner,
} from "react-bootstrap";
import { toast } from "react-toastify";
import { FiMail, FiLock, FiEye, FiEyeOff } from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import { TEST_USERS } from "../data/mockData";

const Login = () => {
  const navigate  = useNavigate();
  const location  = useLocation();
  const { login } = useAuth();

  const redirectTo = location.state?.from?.pathname || "/dashboard";

  const [formData,     setFormData]     = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error) setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.email || !formData.password) {
      setError("Please enter both email and password.");
      return;
    }
    setLoading(true);
    setError("");

    try {
      // ── MOCK AUTH — replace with: const response = await api.post("/auth/login/", formData) ──
      await new Promise((r) => setTimeout(r, 1000));

      const matched = TEST_USERS.find(
        (u) => u.email === formData.email && u.password === formData.password
      );

      if (!matched) {
        setError("Invalid email or password. Please try again.");
        setLoading(false);
        return;
      }

      // Build user object (exclude password before storing)
      const { password, ...userToStore } = matched;
      const mockToken = `mock-token-${matched.id}-${Date.now()}`;

      login(userToStore, mockToken);
      toast.success(`Welcome, ${matched.name}!`);
      navigate(redirectTo, { replace: true });

    } catch (err) {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.pageWrapper}>
      <Container fluid style={{ height: "100%" }}>
        <Row style={{ minHeight: "100vh" }}>

          {/* ── Left Panel ── */}
          <Col lg={6} className="d-none d-lg-flex flex-column justify-content-center" style={styles.leftPanel}>
            <div style={styles.leftContent}>
              <div style={styles.brandMark}><span style={{ fontSize: "1.6rem" }}>⚕</span></div>
              <h1 style={styles.brandName}>AfyaLink AI</h1>
              <p style={styles.brandTagline}>Intelligent Healthcare Referral System</p>
              <div style={styles.featureList}>
                {[
                  "Real-time hospital capacity monitoring",
                  "AI-powered referral recommendations",
                  "Live ambulance tracking and routing",
                  "Instant SMS notifications via Africa's Talking",
                ].map((f, i) => (
                  <div key={i} style={styles.featureItem}>
                    <span style={styles.featureCheck}>✓</span>
                    <span style={styles.featureText}>{f}</span>
                  </div>
                ))}
              </div>
              <p style={styles.leftFooter}>Serving healthcare facilities across Kenya 🇰🇪</p>
            </div>
          </Col>

          {/* ── Right Panel ── */}
          <Col xs={12} lg={6} className="d-flex align-items-center justify-content-center" style={styles.rightPanel}>
            <div style={styles.formWrapper}>

              {/* Mobile brand */}
              <div className="d-lg-none text-center mb-4">
                <span style={{ fontSize: "2rem" }}>⚕</span>
                <h4 style={styles.mobileBrandName}>AfyaLink AI</h4>
              </div>

              <div style={styles.formHeader}>
                <h2 style={styles.formTitle}>Welcome back</h2>
                <p style={styles.formSubtitle}>Sign in to access the referral system</p>
              </div>

              {error && (
                <Alert variant="danger" style={styles.alert} onClose={() => setError("")} dismissible>
                  {error}
                </Alert>
              )}

              <Form onSubmit={handleSubmit} noValidate>
                <Form.Group className="mb-3">
                  <Form.Label style={styles.label}>Email address</Form.Label>
                  <div style={styles.inputWrapper}>
                    <FiMail style={styles.inputIcon} />
                    <Form.Control
                      type="email" name="email"
                      placeholder="you@hospital.go.ke"
                      value={formData.email}
                      onChange={handleChange}
                      style={styles.inputWithIcon}
                      autoComplete="email"
                      disabled={loading} required
                    />
                  </div>
                </Form.Group>

                <Form.Group className="mb-4">
                  <Form.Label style={styles.label}>Password</Form.Label>
                  <div style={styles.inputWrapper}>
                    <FiLock style={styles.inputIcon} />
                    <Form.Control
                      type={showPassword ? "text" : "password"}
                      name="password"
                      placeholder="Enter your password"
                      value={formData.password}
                      onChange={handleChange}
                      style={{ ...styles.inputWithIcon, paddingRight: "42px" }}
                      autoComplete="current-password"
                      disabled={loading} required
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)}
                      style={styles.eyeButton} tabIndex={-1}>
                      {showPassword ? <FiEyeOff size={16} /> : <FiEye size={16} />}
                    </button>
                  </div>
                </Form.Group>

                <Button type="submit" style={styles.submitButton} disabled={loading} className="w-100">
                  {loading
                    ? <><Spinner as="span" animation="border" size="sm" className="me-2" />Signing in...</>
                    : "Sign in to AfyaLink"
                  }
                </Button>
              </Form>



              <p style={styles.footer}>AfyaLink AI · Built for Kenya's healthcare network</p>
            </div>
          </Col>
        </Row>
      </Container>
    </div>
  );
};

const styles = {
  pageWrapper:     { minHeight: "100vh", backgroundColor: "#f0f4f8" },
  leftPanel:       { backgroundColor: "#1a3a5c", padding: "48px", minHeight: "100vh" },
  leftContent:     { maxWidth: "400px" },
  brandMark:       { width: "52px", height: "52px", backgroundColor: "rgba(255,255,255,0.12)", borderRadius: "13px", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "24px" },
  brandName:       { fontSize: "2rem", fontWeight: 700, color: "#ffffff", marginBottom: "6px", letterSpacing: "-0.02em" },
  brandTagline:    { fontSize: "0.97rem", color: "rgba(255,255,255,0.6)", marginBottom: "40px" },
  featureList:     { display: "flex", flexDirection: "column", gap: "14px", marginBottom: "48px" },
  featureItem:     { display: "flex", alignItems: "flex-start", gap: "12px" },
  featureCheck:    { color: "#4ade80", fontWeight: 700, fontSize: "0.88rem", marginTop: "2px", flexShrink: 0 },
  featureText:     { color: "rgba(255,255,255,0.78)", fontSize: "0.92rem", lineHeight: 1.5 },
  leftFooter:      { fontSize: "0.78rem", color: "rgba(255,255,255,0.35)" },
  rightPanel:      { backgroundColor: "#f0f4f8", padding: "40px 24px" },
  formWrapper:     { width: "100%", maxWidth: "420px" },
  mobileBrandName: { color: "#1a3a5c", fontWeight: 700, marginTop: "8px" },
  formHeader:      { marginBottom: "24px" },
  formTitle:       { fontSize: "1.55rem", fontWeight: 700, color: "#1f2937", marginBottom: "4px" },
  formSubtitle:    { fontSize: "0.88rem", color: "#6b7280", margin: 0 },
  alert:           { fontSize: "0.88rem", borderRadius: "8px", marginBottom: "20px" },
  label:           { fontSize: "0.78rem", fontWeight: 600, color: "#374151", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "6px" },
  inputWrapper:    { position: "relative" },
  inputIcon:       { position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "#9ca3af", fontSize: "16px", zIndex: 1, pointerEvents: "none" },
  inputWithIcon:   { paddingLeft: "38px", height: "44px", fontSize: "0.93rem", borderColor: "#e5e7eb", borderRadius: "8px", backgroundColor: "#ffffff" },
  eyeButton:       { position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "#9ca3af", cursor: "pointer", padding: "4px", display: "flex", alignItems: "center" },
  submitButton:    { height: "46px", fontSize: "0.95rem", fontWeight: 600, borderRadius: "8px", backgroundColor: "#2563a8", borderColor: "#2563a8", letterSpacing: "0.01em", border: "none" },

  footer:          { textAlign: "center", fontSize: "0.76rem", color: "#b0b8c4", marginTop: "20px", marginBottom: 0 },
};

export default Login;
