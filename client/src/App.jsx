import { Link, Routes, Route } from "react-router-dom";
import Home from "./pages/Home.jsx";
import Analysis from "./pages/Analysis.jsx";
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
  return (
    <>
      <header className="navbar">
        <Link className="brand" to="/">
          ✦ SkinSense
        </Link>

        <nav>
          <Link to="/">Home</Link>
          <Link to="/analysis">Skin analysis</Link>
        </nav>
      </header>

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/analysis" element={<Analysis />} />

        <Route path="*" element={<NotFound />} />
      </Routes>

      <footer className="footer">
        SkinSense · Understand your skin. Discover better skincare.
      </footer>
    </>
  );
}
