import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

// Base styles first, so App and page styles can build on them
import "./index.css";
import App from "./App.jsx";
import MessageDialog from "./components/MessageDialog.jsx";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />

      {/* Site messages: a popup closed with OK */}
      <MessageDialog />
    </BrowserRouter>
  </React.StrictMode>,
);
