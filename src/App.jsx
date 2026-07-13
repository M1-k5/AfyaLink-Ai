/**
 * App.jsx — Root Component & Route Configuration
 * Updated:
 *  - Fixed ReferralProvider nesting (must be inside Router)
 *  - All routes properly configured
 */

import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { ToastContainer }      from "react-toastify";
import { AuthProvider }        from "./context/AuthContext";
import { ReferralProvider }    from "./context/ReferralContext";
import ProtectedRoute          from "./components/common/ProtectedRoute";
import Login                   from "./pages/Login";
import Dashboard               from "./pages/Dashboard";
import PatientRegistration     from "./pages/PatientRegistration";
import HospitalManagement      from "./pages/HospitalManagement";
import ResourceMonitoring      from "./pages/ResourceMonitoring";
import GISMap                  from "./pages/GISMap";
import AnalyticsDashboard      from "./pages/AnalyticsDashboard";
import BloodBank               from "./pages/BloodBank";
import BloodStockOverview      from "./pages/BloodStockOverview";
import UsersPage               from "./pages/UsersPage";
import NotificationsPage       from "./pages/NotificationsPage";
import AppointmentsPage        from "./pages/AppointmentsPage";
import ReferralList            from "./pages/referrals/ReferralList";
import ReferralNew             from "./pages/referrals/ReferralNew";
import ReferralDetail          from "./pages/referrals/ReferralDetail";
import ReferralManagement      from "./pages/ReferralManagement";

function App() {
  return (
    <AuthProvider>
      <Router>
        {/* ReferralProvider inside Router so navigate() works correctly */}
        <ReferralProvider>
          <ToastContainer
            position="bottom-right"
            autoClose={4000}
            hideProgressBar={false}
            newestOnTop
            closeOnClick
            pauseOnHover
            theme="light"
          />
          <Routes>

            {/* PUBLIC */}
            <Route path="/"      element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<Login />} />

            {/* DASHBOARD */}
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />

            {/* PATIENTS — staff only */}
            <Route path="/patients/register" element={
              <ProtectedRoute allowedRoles={["staff"]}>
                <PatientRegistration />
              </ProtectedRoute>
            }/>

            {/* REFERRALS */}
            <Route path="/referrals" element={
              <ProtectedRoute allowedRoles={["system_admin","hospital_admin","doctor","dispatcher"]}>
                <ReferralList />
              </ProtectedRoute>
            }/>
            <Route path="/referrals/new" element={
              <ProtectedRoute allowedRoles={["doctor"]}>
                <ReferralNew />
              </ProtectedRoute>
            }/>
            <Route path="/referrals/:id" element={
              <ProtectedRoute allowedRoles={["system_admin","hospital_admin","doctor","dispatcher"]}>
                <ReferralDetail />
              </ProtectedRoute>
            }/>

            {/* HOSPITALS */}
            <Route path="/hospitals" element={
              <ProtectedRoute allowedRoles={["system_admin","hospital_admin"]}>
                <HospitalManagement />
              </ProtectedRoute>
            }/>

            {/* RESOURCES */}
            <Route path="/resources" element={
              <ProtectedRoute allowedRoles={["system_admin","hospital_admin","staff"]}>
                <ResourceMonitoring />
              </ProtectedRoute>
            }/>

            {/* GIS MAP */}
            <Route path="/map" element={
              <ProtectedRoute allowedRoles={["system_admin","hospital_admin","dispatcher"]}>
                <GISMap />
              </ProtectedRoute>
            }/>

            {/* ANALYTICS */}
            <Route path="/analytics" element={
              <ProtectedRoute allowedRoles={["system_admin"]}>
                <AnalyticsDashboard />
              </ProtectedRoute>
            }/>

            {/* BLOOD */}
            <Route path="/blood-stock" element={
              <ProtectedRoute allowedRoles={["system_admin"]}>
                <BloodStockOverview />
              </ProtectedRoute>
            }/>
            <Route path="/blood-bank" element={
              <ProtectedRoute allowedRoles={["hospital_admin","staff","doctor"]}>
                <BloodBank />
              </ProtectedRoute>
            }/>

            {/* NOTIFICATIONS */}
            <Route path="/notifications" element={
              <ProtectedRoute>
                <NotificationsPage />
              </ProtectedRoute>
            }/>

            {/* USERS */}
            <Route path="/users" element={
              <ProtectedRoute allowedRoles={["system_admin","hospital_admin"]}>
                <UsersPage />
              </ProtectedRoute>
            }/>

            {/* APPOINTMENTS */}
            <Route path="/appointments" element={
              <ProtectedRoute allowedRoles={["staff"]}>
                <AppointmentsPage />
              </ProtectedRoute>
            }/>

            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </ReferralProvider>
      </Router>
    </AuthProvider>
  );
}

export default App;
