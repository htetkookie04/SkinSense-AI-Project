import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { Link, NavLink, Routes, Route, useLocation } from "react-router-dom";
import gsap from "gsap";

import ScrollReveal from "./components/ScrollReveal";
import ScrollMotion from "./components/ScrollMotion";
import Home from "./pages/Home.jsx";
import Analysis from "./pages/Analysis.jsx";
import About from "./pages/About";
import IngredientChecker from "./pages/IngredientChecker";
import Questionnaire from "./pages/Questionnaire";
import BackToTop from "./components/BackToTop";
import {
  initSmoothScroll,
  prefersReducedMotion,
  scrollToTop,
} from "./lib/smoothScroll";

import "./App.css";

const NAV_LINKS = [
  { to: "/", label: "Home" },
  { to: "/analysis", label: "Skin Analysis" },
  { to: "/questionnaire", label: "Questionnaire" },
  { to: "/ingredient-checker", label: "Ingredient Checker" },
  { to: "/about", label: "About" },
];

function NotFound() {
  return (
    <main className="container not-found">
      <h1>Page not found</h1>
      <Link className="button" to="/">
        Return home
      </Link>
    </main>
  );
}

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navRef = useRef(null);

  const closeMenu = () => setMenuOpen(false);

  // Navbar entrance, once per visit: fade in and slide down 16px.
  // Runs before paint; only JS hides it, so it can never stay hidden.
  useLayoutEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const tween = gsap.fromTo(
      navRef.current,
      { opacity: 0, y: -16 },
      {
        opacity: 1,
        y: 0,
        duration: 0.8,
        ease: "power3.out",
        clearProps: "opacity,transform",
      },
    );
    return () => tween.revert();
  }, []);

  // Smooth inertia scrolling for the whole site (off for reduced motion)
  useEffect(() => initSmoothScroll(), []);

  // Jump to the top and close the menu when the page changes
  useEffect(() => {
    scrollToTop({ immediate: true });
    closeMenu();
  }, [location.pathname]);

  // Turn the floating navbar into solid glass after scrolling
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      {/* Animated background */}
      <div className="aurora" aria-hidden="true">
        <span className="aurora-blob aurora-one"></span>
        <span className="aurora-blob aurora-two"></span>
        <span className="aurora-blob aurora-three"></span>
      </div>

      {/* Floating glass navigation */}
      <header ref={navRef} className={`navbar ${scrolled ? "scrolled" : ""}`}>
        <div className="navbar-container">
          <Link className="brand" to="/" onClick={closeMenu}>
            <img src="/logo.png" alt="" />
            <span>SkinSense</span>
          </Link>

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

          <nav
            id="navbar-links"
            className={`navbar-links ${menuOpen ? "open" : ""}`}
          >
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === "/"}
                onClick={closeMenu}
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <Link className="nav-cta" to="/analysis" onClick={closeMenu}>
            Analyze skin
            <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </header>

      {/* Page content with an enter transition on every route change */}
      <main className="page-content">
        <ScrollReveal />
        <ScrollMotion />

        <div className="page-transition" key={location.pathname}>
          <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/analysis" element={<Analysis />} />
            <Route path="/questionnaire" element={<Questionnaire />} />
            <Route path="/about" element={<About />} />
            <Route path="/ingredient-checker" element={<IngredientChecker />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>
      </main>

      {/* Footer */}
      <footer className="site-footer">
        <div className="footer-top">
          <div>
            <p className="footer-title">
              Healthy skin starts with understanding
            </p>
            <nav className="footer-links" aria-label="Footer">
              {NAV_LINKS.map((link) => (
                <Link key={link.to} to={link.to}>
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          <p className="footer-note">
            Educational project · Not a medical diagnosis
          </p>
        </div>

        <div className="footer-wordmark" aria-hidden="true">
          skinsense
        </div>
      </footer>

      <BackToTop />
    </>
  );
}
