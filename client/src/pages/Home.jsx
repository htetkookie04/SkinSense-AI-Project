import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";

export default function Home() {
  const revealRef = useRef(null);

  useEffect(() => {
    const elements = revealRef.current?.querySelectorAll(".home-reveal");

    if (!elements) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 },
    );

    elements.forEach((element) => observer.observe(element));

    return () => observer.disconnect();
  }, []);

  return (
    <main className="home-page" ref={revealRef}>
      {/* HERO SECTION */}
      <section className="home-hero">
        <div className="home-hero-container">
          <div className="home-hero-content">
            <span className="home-eyebrow">
              <span className="eyebrow-dot"></span>
              WELCOME TO SKINSENSE
            </span>

            <h1>
              Understand your skin.
              <span className="gradient-text"> Discover better skincare.</span>
            </h1>

            <p className="home-description">
              Explore an AI-assisted skin image analysis experience and discover
              general skincare information tailored to your skin profile.
            </p>

            <div className="home-actions">
              <Link className="button home-primary-btn" to="/analysis">
                Start Skin Analysis
                <span className="home-arrow">→</span>
              </Link>
            </div>

            <div className="home-trust-note">
              <span>✦</span>
              AI-assisted skincare education
            </div>
          </div>

          {/* HERO VISUAL */}
          <div className="home-hero-visual">
            <div className="hero-decoration hero-decoration-one"></div>
            <div className="hero-decoration hero-decoration-two"></div>

            <div className="hero-plant-decoration">✿</div>

            <div className="hero-image-card">
              <div className="hero-card-top">
                <span className="hero-card-dot"></span>
                SKINSENSE AI
              </div>

              <div className="hero-face-illustration">
                <div className="face-glow"></div>

                <div className="face-shape">
                  <div className="face-hair"></div>

                  <div className="face-eyebrows">
                    <span></span>
                    <span></span>
                  </div>

                  <div className="face-eyes">
                    <span></span>
                    <span></span>
                  </div>

                  <div className="face-nose"></div>
                  <div className="face-mouth"></div>
                  <div className="face-blush left"></div>
                  <div className="face-blush right"></div>
                </div>
              </div>

              <div className="hero-analysis-label">
                <span className="analysis-label-icon">✦</span>

                <div>
                  <strong>Skin Analysis</strong>
                  <small>Explore your skin condition</small>
                </div>

                <span className="analysis-status">AI</span>
              </div>
            </div>

            <div className="floating-leaf leaf-one">✿</div>
            <div className="floating-leaf leaf-two">❋</div>
            <div className="floating-leaf leaf-three">✦</div>

            <div className="hero-floating-note">
              <span>🌿</span>

              <div>
                <strong>Better Skin Knowledge</strong>
                <small>One step at a time</small>
              </div>
            </div>
          </div>
        </div>

        <div className="hero-bottom-decoration"></div>
      </section>

      {/* HOW IT WORKS */}
      <section className="home-how-section">
        <div className="container">
          <div className="home-section-heading home-reveal">
            <span className="home-section-tag">SIMPLE & EASY</span>

            <h2>Your skincare journey starts here.</h2>

            <p>
              Discover a simple way to explore your skin and understand skincare
              ingredients.
            </p>
          </div>

          <div className="home-feature-grid">
            <article className="home-feature-card home-reveal">
              <div className="feature-icon">📸</div>
              <span className="feature-number">01</span>

              <h3>Upload Your Image</h3>

              <p>
                Upload a clear skin image to begin your AI-assisted skin
                analysis.
              </p>
            </article>

            <article className="home-feature-card home-reveal">
              <div className="feature-icon">✦</div>
              <span className="feature-number">02</span>

              <h3>Explore Your Results</h3>

              <p>
                Review experimental model predictions and educational
                information about your skin.
              </p>
            </article>

            <article className="home-feature-card home-reveal">
              <div className="feature-icon">🌿</div>
              <span className="feature-number">03</span>

              <h3>Discover Ingredients</h3>

              <p>
                Explore skincare ingredients based on your skin type and
                sensitivity.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* ABOUT SKINSENSE */}
      <section className="home-about-section">
        <div className="home-about-content home-reveal visible">
          <div className="home-about-text">
            <span className="home-section-tag">GET TO KNOW US</span>

            <h2>
              More than skin analysis.
              <span className="gradient-text">
                {" "}
                A journey to better skin knowledge.
              </span>
            </h2>

            <p>
              SkinSense is an AI-assisted skincare project designed to make skin
              education more accessible. Discover our project, meet the team
              behind it, and learn about the technology that powers SkinSense.
            </p>

            <Link to="/about" className="button home-about-btn">
              Discover About SkinSense
              <span className="home-arrow">→</span>
            </Link>
          </div>

          <div className="home-about-visual">
            <div className="about-visual-icon">🌿</div>

            <span className="about-visual-small">OUR PROJECT</span>

            <h3>Technology meets skincare education.</h3>

            <p>Explore our mission, team, AI models, and project journey.</p>

            <div className="about-visual-decoration">✿</div>
          </div>
        </div>
      </section>

      {/* CALL TO ACTION */}
      <section className="home-cta-section home-reveal visible">
        <div className="home-cta-content">
          <span>YOUR SKINCARE JOURNEY</span>

          <h2>Get to know your skin better.</h2>

          <p>Start exploring your skin with SkinSense today.</p>

          <Link to="/analysis" className="button home-cta-btn">
            Explore Skin Analysis →
          </Link>
        </div>
      </section>

      {/* DISCLAIMER */}
      <p className="home-disclaimer">
        SkinSense provides experimental AI-assisted results and general skincare
        education. It is not a medical diagnosis or a substitute for
        professional medical advice.
      </p>
    </main>
  );
}
