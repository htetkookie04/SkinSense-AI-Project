import { useState, useEffect } from "react";
import { Link, Routes, Route, useLocation } from "react-router-dom";

import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import ScrollReveal from "./components/ScrollReveal";
import Home from "./pages/Home.jsx";
import Analysis from "./pages/Analysis.jsx";
import About from "./pages/About";
import IngredientChecker from "./pages/IngredientChecker";
import Questionnaire from "./pages/Questionnaire";
import BackToTop from "./components/BackToTop";

import "./App.css";

function NotFound() {
  return (
    <main className="container">
      <h1>Page not found</h1>
      <Link to="/">Return home</Link>
    </main>
  );
}

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  const closeMenu = () => setMenuOpen(false);

  const isActive = (path) => (location.pathname === path ? "active" : "");

  // Smooth scroll when changing pages
  useEffect(() => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
    closeMenu();
  }, [location.pathname]);

  return (
    <>
      {/* Glass Navigation */}
      <header className="navbar">
        <div className="navbar-container">
          {/* Brand Logo */}
          <Link className="brand" to="/" onClick={closeMenu}>
            <img src="/logo.png" alt="SkinSense Logo" />
          </Link>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            className={`menu-toggle ${menuOpen ? "active" : ""}`}
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="navbar-links"
          >
            <span></span>
            <span></span>
            <span></span>
          </button>

          {/* Navigation Links */}
          <nav
            id="navbar-links"
            className={`navbar-links ${menuOpen ? "open" : ""}`}
          >
            <Link className={isActive("/")} to="/" onClick={closeMenu}>
              Home
            </Link>

            <Link
              className={isActive("/analysis")}
              to="/analysis"
              onClick={closeMenu}
            >
              Skin Analysis
            </Link>

            <Link
              className={isActive("/questionnaire")}
              to="/questionnaire"
              onClick={closeMenu}
            >
              Skin Questionnaire
            </Link>

            <Link
              className={isActive("/about")}
              to="/about"
              onClick={closeMenu}
            >
              About
            </Link>

            <Link
              className={isActive("/ingredient-checker")}
              to="/ingredient-checker"
              onClick={closeMenu}
            >
              Ingredient Checker
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Application */}
      <main className="page-content">
        <ScrollReveal />

        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/analysis" element={<Analysis />} />
          <Route path="/questionnaire" element={<Questionnaire />} />
          <Route path="/about" element={<About />} />
          <Route path="/ingredient-checker" element={<IngredientChecker />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      {/* Footer */}
      <footer className="footer">
        SkinSense · Understand your skin. Discover better skincare.
      </footer>

      {/* Global Back to Top */}
      <BackToTop />
    </>
  );
}
