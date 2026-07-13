/**
 * ReferralContext.jsx — Shared Referral State
 * ---------------------------------------------
 * Provides a shared referrals list across the app so that
 * when a doctor creates a new referral it immediately appears
 * in the referral list without needing a backend.
 *
 * API INTEGRATION:
 *  Replace useState(MOCK_REFERRALS) with a useEffect that calls
 *  GET /api/referrals/ and POST /api/referrals/
 */

import React, { createContext, useContext, useState } from "react";
import { MOCK_REFERRALS } from "../data/mockData";

const ReferralContext = createContext(null);

export const ReferralProvider = ({ children }) => {
  const [referrals, setReferrals] = useState(MOCK_REFERRALS);

  /**
   * addReferral — called from ReferralNew on successful submit
   * Adds new referral to the top of the list
   */
  const addReferral = (newReferral) => {
    setReferrals((prev) => [newReferral, ...prev]);
  };

  /**
   * updateReferral — called from ReferralDetail on status change
   * Updates an existing referral in the list
   */
  const updateReferral = (updated) => {
    setReferrals((prev) =>
      prev.map((r) => r.id === updated.id ? updated : r)
    );
  };

  return (
    <ReferralContext.Provider value={{ referrals, addReferral, updateReferral }}>
      {children}
    </ReferralContext.Provider>
  );
};

export const useReferrals = () => {
  const context = useContext(ReferralContext);
  if (!context) throw new Error("useReferrals must be used inside ReferralProvider");
  return context;
};

export default ReferralContext;
