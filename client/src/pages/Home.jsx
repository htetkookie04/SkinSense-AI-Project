import { Link } from "react-router-dom";

export default function Home() {
  return (
    <main className="container">
      <section style={{ padding: "88px 0 56px", maxWidth: 760 }}>
        <p
          style={{ color: "#176b55", fontWeight: 800, letterSpacing: ".08em" }}
        >
          WELCOME TO SKINSENSE
        </p>
        <h1
          style={{
            fontSize: "clamp(2.5rem,6vw,4.5rem)",
            lineHeight: 1.05,
            margin: "16px 0",
          }}
        >
          Understand your skin. Discover better skincare.
        </h1>
        <p className="muted">
          Explore an AI-assisted skin image analysis experience and learn about
          general skincare options.
        </p>
        <Link className="button" to="/analysis">
          Start skin analysis →
        </Link>
      </section>
      <section className="panel">
        <h2>How it works</h2>
        <p className="muted">
          Upload an image, receive an experimental model result, and review
          general educational information. This tool is not a medical diagnosis.
        </p>
      </section>
    </main>
  );
}
