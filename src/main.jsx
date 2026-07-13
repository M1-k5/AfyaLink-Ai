/**
 * main.jsx — App Entry Point
 * --------------------------
 * This is the very first file React loads.
 * It mounts the entire app into the <div id="root"> in index.html.
 * We import Bootstrap CSS here so it's available globally across all pages.
 */

import React from "react";
import ReactDOM from "react-dom/client";

// Bootstrap CSS — must be imported before App so styles load globally
import "bootstrap/dist/css/bootstrap.min.css";

// Toast notification styles — for success/error popups across the app
import "react-toastify/dist/ReactToastify.css";

// Our root App component which contains all routing
import App from "./App";

// Global styles (custom font + minor overrides)
import "./index.css";

// Mount the app into the #root div in index.html
ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {/*
      StrictMode helps catch common bugs during development.
      It runs checks twice in dev mode — harmless in production.
    */}
    <App />
  </React.StrictMode>
);
