/**
 * AuthContext.jsx — Authentication State Manager
 * ------------------------------------------------
 * Updated per DeepSeek brief:
 *  - system_admin: national level, read-only resources
 *  - hospital_admin: own hospital, accept/reject referrals, manage staff
 *  - doctor: create referrals, AI recommendations
 *  - dispatcher: Nairobi + Kiambu scope
 *  - staff: register patients, update resources
 */

import React, { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem("referral_user");
    return stored ? JSON.parse(stored) : null;
  });

  const [token, setToken] = useState(() =>
    localStorage.getItem("referral_token") || null
  );

  const login = (userData, authToken) => {
    setUser(userData);
    setToken(authToken);
    localStorage.setItem("referral_user", JSON.stringify(userData));
    localStorage.setItem("referral_token", authToken);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem("referral_user");
    localStorage.removeItem("referral_token");
  };

  const isAuthenticated = !!token;

  /** Check single or multiple roles */
  const hasRole = (roles) => {
    if (!user) return false;
    if (Array.isArray(roles)) return roles.includes(user.role);
    return user.role === roles;
  };

  /** system_admin only */
  const isSystemAdmin = () => user?.role === "system_admin";

  /** hospital_admin only */
  const isHospitalAdmin = () => user?.role === "hospital_admin";

  /** doctor only */
  const isDoctor = () => user?.role === "doctor";

  /** dispatcher only */
  const isDispatcher = () => user?.role === "dispatcher";

  /** hospital staff only */
  const isStaff = () => user?.role === "staff";

  /**
   * canEditHospital(hospitalId)
   * Only hospital_admin of that specific hospital OR staff of that hospital
   */
  const canEditHospital = (hospitalId) => {
    if (!user) return false;
    if (["hospital_admin", "staff"].includes(user.role)) {
      return Number(user.hospital_id) === Number(hospitalId);
    }
    return false;
  };

  /**
   * canViewAllData()
   * system_admin and dispatcher can see across hospitals
   */
  const canViewAllData = () => {
    if (!user) return false;
    return ["system_admin", "dispatcher"].includes(user.role);
  };

  /**
   * canRegisterPatients()
   * ONLY staff can register patients
   */
  const canRegisterPatients = () => user?.role === "staff";

  /**
   * canCreateReferral()
   * ONLY doctors can create referrals
   */
  const canCreateReferral = () => user?.role === "doctor";

  /**
   * canManageReferral(referral)
   * hospital_admin can accept/reject referrals for their hospital
   */
  const canManageReferral = (referral) => {
    if (!user || !referral) return false;
    if (user.role === "hospital_admin") {
      return Number(user.hospital_id) === Number(referral.destHospitalId);
    }
    return false;
  };

  /**
   * getHospitalId()
   * Returns scoped hospital_id for hospital-level roles
   */
  const getHospitalId = () => {
    if (!user) return null;
    if (["hospital_admin", "staff", "doctor"].includes(user.role)) {
      return user.hospital_id || null;
    }
    return null;
  };

  /**
   * getDispatcherRegions()
   * Dispatcher is scoped to Nairobi + Kiambu only
   */
  const getDispatcherRegions = () => ["Nairobi", "Kiambu"];

  const value = {
    user,
    token,
    login,
    logout,
    isAuthenticated,
    hasRole,
    isSystemAdmin,
    isHospitalAdmin,
    isDoctor,
    isDispatcher,
    isStaff,
    canEditHospital,
    canViewAllData,
    canRegisterPatients,
    canCreateReferral,
    canManageReferral,
    getHospitalId,
    getDispatcherRegions,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside an AuthProvider");
  return context;
};

export default AuthContext;
