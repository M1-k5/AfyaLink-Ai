/**
 * src/pages/ReferralManagement.jsx
 * ----------------------------------
 * Redirects to /referrals (the actual list page).
 * Keeps App.jsx clean — this route now handled by referral sub-pages.
 */
import { Navigate } from "react-router-dom";
const ReferralManagement = () => <Navigate to="/referrals" replace />;
export default ReferralManagement;
