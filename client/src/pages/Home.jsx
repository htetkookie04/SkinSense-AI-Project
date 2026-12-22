import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { prefersReducedMotion } from "../lib/smoothScroll";
import "./Home.css";

gsap.registerPlugin(ScrollTrigger);

// Photos: Unsplash License, see public/images/CREDITS.md
const HERO_PHOTO = "/images/hero-portrait.jpg";
const SERUM_PHOTO = "/images/serum-closeup.jpg";
const SIGNALS_PHOTO = "/images/skin-signals.jpg";
const CALM_PHOTO = "/images/spa-calm.jpg";

// Real project numbers (results/val_results_all.csv, SkinSense_Dataset/README.md)
const HERO_STATS = [
  { value: 1527, suffix: "", label: "Curated images" },
  { value: 87.6, suffix: "%", label: "M3 validation macro-F1", decimals: 1 },
  { value: 5, suffix: "", label: "Skin concerns" },
];

const CONCERNS = [
  "Acne & blemishes",
  "Dark spots & pigmentation",
  "Dry & flaky skin",
  "Visible redness",
  "No obvious concern",
];

const STEPS = [
  {
    key: "scan",
    label: "Scan",
    icon: "◎",
    title: "Upload a clear photo",
    text: "Choose a JPG, PNG or WebP image of your facial skin. SkinSense straightens phone photos automatically.",
  },
  {
    key: "analyze",
    label: "Analyze",
    icon: "✦",
    title: "Compare three AI models",
    text: "Pick a classic SVM, a feature-extraction model, or the fine-tuned EfficientNet and see its top-3 predictions.",
  },
  {
    key: "routine",
    label: "Routine",
    icon: "❋",
    title: "Discover your ingredients",
    text: "Get ingredient ideas matched to the predicted concern, then check any product list against your skin type.",
  },
];

const MODEL_SCORES = [
  { name: "M1 · SVM (RBF)", score: 63.5 },
  { name: "M2 · EfficientNet + LogReg", score: 79.0 },
  { name: "M3 · EfficientNet-B0", score: 87.6 },
];

// "1,527", "87.6%", "5": the exact text shown in the hero stats
function formatStat({ decimals = 0, suffix = "" }, value) {
  return (
    value.toLocaleString("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }) + suffix
  );
}

// Group the headline words into the lines the browser actually wrapped them
// into, so each line can be revealed as one piece
function groupByLine(words) {
  const lines = [];
  words.forEach((word) => {
    const last = lines[lines.length - 1];
    if (last && Math.abs(last.top - word.offsetTop) < 4) last.words.push(word);
    else lines.push({ top: word.offsetTop, words: [word] });
  });
  return lines.map((line) => line.words);
}

// Hero intro: one timeline for the load sequence (part 1), followed by the
// face scan (part 2). Start states are set by JS before the first paint, so
// if this code never runs, everything is simply visible.
function playHeroIntro(hero) {
  const q = gsap.utils.selector(hero);
  const ease = "power3.out";

  const pill = q(".hx-pill");
  const words = q(".hx-title .word");
  const lead = q(".hx-lead");
  const actions = q(".hx-actions");
  const portrait = q(".hx-portrait");
  const face = q(".hx-face");
  const statItems = q(".hx-stats > div");
  const counters = q(".hx-count");
  const frame = q(".hx-scan-frame")[0];
  const corners = q(".hx-scan-frame .scan-corner");
  const scanLine = q(".hx-scan-line");
  const dots = q(".hx-dot");
  const chipOne = q(".chip-one");
  const chipTwo = q(".chip-two");

  // ---- Start states (opacity only, never visibility: buttons stay clickable)
  gsap.set(pill, { opacity: 0 });
  gsap.set(words, { opacity: 0, y: 28, filter: "blur(12px)" });
  gsap.set([lead, actions, statItems], { opacity: 0, y: 20 });
  // Negative insets keep the glow and shadow outside the box unclipped
  gsap.set(portrait, { clipPath: "inset(100% -20% -20% -20%)" });
  gsap.set(face, { "--face-scale": 1.08 });
  gsap.set(frame, { opacity: 0 });
  corners.forEach((corner) => {
    const left =
      corner.classList.contains("tl") || corner.classList.contains("bl");
    const top =
      corner.classList.contains("tl") || corner.classList.contains("tr");
    gsap.set(corner, { opacity: 0, x: left ? -10 : 10, y: top ? -10 : 10 });
  });
  gsap.set(dots, { opacity: 0, scale: 0 });
  // Chips move through CSS variables on the translate property, so the
  // pointer parallax on their transform keeps working
  gsap.set(chipOne, { opacity: 0, "--chip-x": "-40px", "--chip-y": "0px" });
  gsap.set(chipTwo, { opacity: 0, "--chip-x": "40px", "--chip-y": "0px" });

  // ---- Loops, created now (so the context can revert them) and started later
  // Scan line: a 1.8s sweep plus a 2.2s rest = one pass every 4s
  const scan = gsap.fromTo(
    scanLine,
    { y: 0 },
    {
      y: () => frame.offsetHeight + 70,
      duration: 1.8,
      ease: "sine.inOut",
      repeat: -1,
      repeatDelay: 2.2,
      repeatRefresh: true,
      paused: true,
    },
  );
  // Chips float y ±6px on a 5s cycle, in opposite directions and out of sync
  const float = (chip, dir) =>
    gsap
      .timeline({ paused: true })
      .to(chip, {
        "--chip-y": `${-6 * dir}px`,
        duration: 1.25,
        ease: "sine.out",
      })
      .to(chip, {
        "--chip-y": `${6 * dir}px`,
        duration: 2.5,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
      });
  const floatOne = float(chipOne, 1);
  const floatTwo = float(chipTwo, -1);

  // ---- Part 1: hero on load (about 2s)
  // Paused until the webfont is ready (see start below)
  const tl = gsap.timeline({ defaults: { ease }, paused: true });
  const clearAll = "opacity,transform,filter";

  tl.to(pill, { opacity: 1, duration: 0.6, clearProps: "opacity" }, 0.1);

  tl.to(lead, { opacity: 1, y: 0, duration: 0.8, clearProps: clearAll }, 0.65)
    .to(actions, { opacity: 1, y: 0, duration: 0.8, clearProps: clearAll }, 0.8)
    .to(
      portrait,
      {
        clipPath: "inset(-20% -20% -20% -20%)",
        duration: 1.3,
        ease: "power3.inOut",
        clearProps: "clipPath",
      },
      0.3,
    )
    .to(
      face,
      { "--face-scale": 1, duration: 1.6, clearProps: "--face-scale" },
      0.3,
    )
    .to(
      statItems,
      { opacity: 1, y: 0, duration: 0.8, stagger: 0.1, clearProps: clearAll },
      0.9,
    );

  // Count each stat up from 0 to its exact original text
  counters.forEach((counter, index) => {
    const stat = HERO_STATS[index];
    const finalText = counter.textContent;
    const box = counter.parentElement;
    const state = { value: 0 };

    // Lock the width so the changing digits cannot shift the layout
    box.style.minWidth = `${box.offsetWidth}px`;
    counter.textContent = formatStat(stat, 0);

    tl.to(
      state,
      {
        value: stat.value,
        duration: 1.3,
        ease: "power2.out",
        onUpdate: () => {
          counter.textContent = formatStat(stat, state.value);
        },
        onComplete: () => {
          counter.textContent = finalText;
          box.style.minWidth = "";
        },
      },
      0.9 + index * 0.1,
    );
  });

  // ---- Part 2: face scan, once the portrait is in
  tl.to(frame, { opacity: 1, duration: 0.6, clearProps: "opacity" }, 1.2)
    .to(
      corners,
      {
        opacity: 1,
        x: 0,
        y: 0,
        duration: 0.9,
        stagger: 0.05,
        clearProps: clearAll,
      },
      1.25,
    )
    .call(() => scan.play(), null, 1.9)
    .to(
      dots,
      {
        opacity: 1,
        scale: 1,
        duration: 0.6,
        stagger: 0.25,
        clearProps: clearAll,
      },
      1.9,
    )
    .to(
      chipOne,
      { opacity: 1, "--chip-x": "0px", duration: 0.9, clearProps: "opacity" },
      2.35,
    )
    .to(
      chipTwo,
      { opacity: 1, "--chip-x": "0px", duration: 0.9, clearProps: "opacity" },
      2.5,
    )
    .call(() => floatOne.play(), null, 3.25)
    .call(() => floatTwo.play(), null, 3.9);

  return {
    // Headline lines are measured once the font has loaded, then it all plays
    start() {
      groupByLine(words).forEach((line, index) => {
        tl.to(
          line,
          {
            opacity: 1,
            y: 0,
            filter: "blur(0px)",
            duration: 0.9,
            clearProps: clearAll,
          },
          0.2 + index * 0.12,
        );
      });
      tl.play();
    },
    // Put the stats text back if the page is left mid-count
    restore() {
      counters.forEach((counter, index) => {
        const stat = HERO_STATS[index];
        counter.textContent = formatStat(stat, stat.value);
        counter.parentElement.style.minWidth = "";
      });
    },
  };
}

// Mini app screen inside the phone mockup, one per step
function PhoneScreen({ step }) {
  if (step === "scan") {
    return (
      <div className="phone-screen-body" key="scan">
        <p className="phone-kicker">Skin scan</p>
        <div className="phone-scan">
          <img src={SERUM_PHOTO} alt="" />
          <span className="phone-scan-line"></span>
          <span className="scan-corner tl"></span>
          <span className="scan-corner tr"></span>
          <span className="scan-corner bl"></span>
          <span className="scan-corner br"></span>
        </div>
        <p className="phone-title">Analyzing your skin…</p>
        <div className="phone-progress">
          <span></span>
        </div>
      </div>
    );
  }

  if (step === "analyze") {
    return (
      <div className="phone-screen-body" key="analyze">
        <p className="phone-kicker">Result · M3</p>
        <p className="phone-title">Visible redness</p>
        <div className="phone-bars">
          {[
            ["Redness", 97],
            ["Acne", 2],
            ["Dark spots", 1],
          ].map(([name, value], index) => (
            <div className="phone-bar" key={name} style={{ "--i": index }}>
              <span>{name}</span>
              <div>
                <i style={{ "--w": `${value}%` }}></i>
              </div>
              <b>{value}%</b>
            </div>
          ))}
        </div>
        <p className="phone-chip">Above 90% confidence threshold</p>
      </div>
    );
  }

  return (
    <div className="phone-screen-body" key="routine">
      <p className="phone-kicker">Today's routine</p>
      <p className="phone-title">Your skin routine is ready</p>
      <ul className="phone-list">
        {["Niacinamide", "Panthenol", "Colloidal Oatmeal", "Zinc Oxide"].map(
          (name, index) => (
            <li key={name} style={{ "--i": index }}>
              <span>✓</span>
              {name}
            </li>
          ),
        )}
      </ul>
    </div>
  );
}

export default function Home() {
  const pageRef = useRef(null);
  const heroRef = useRef(null);
  const copyRef = useRef(null);
  const statsRef = useRef(null);
  const visualRef = useRef(null);
  const [activeStep, setActiveStep] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);

  // Reveal sections as they scroll into view
  useEffect(() => {
    const elements = pageRef.current?.querySelectorAll(".hx-reveal");
    if (!elements) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.18, rootMargin: "0px 0px -40px 0px" },
    );

    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  // Cycle through the steps until the user picks one
  useEffect(() => {
    if (!autoPlay) return undefined;
    const timer = setInterval(
      () => setActiveStep((current) => (current + 1) % STEPS.length),
      3800,
    );
    return () => clearInterval(timer);
  }, [autoPlay]);

  // Hero intro (parts 1 and 2). useLayoutEffect sets the start states before
  // the first paint, so nothing flashes. Reduced motion: no intro at all.
  useLayoutEffect(() => {
    const hero = heroRef.current;
    if (!hero || prefersReducedMotion()) return undefined;

    let intro;
    let cancelled = false;
    const ctx = gsap.context(() => {
      intro = playHeroIntro(hero);
    }, hero);

    // Wait for the webfont (at most 800ms) so the lines are measured right
    const fontsReady = document.fonts
      ? document.fonts.ready
      : Promise.resolve();
    Promise.race([
      fontsReady,
      new Promise((done) => setTimeout(done, 800)),
    ]).then(() => {
      if (!cancelled) ctx.add(() => intro.start());
    });

    return () => {
      cancelled = true;
      ctx.revert();
      intro.restore();
    };
  }, []);

  // Scroll-linked motion: hero parallax and floating images.
  // scrub: 1 follows the scrollbar smoothly, so scrolling up reverses it.
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;

    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      const hero = {
        trigger: heroRef.current,
        start: "top top",
        end: "bottom top",
        scrub: 1,
      };

      // Desktop: layered parallax. Mobile: the layout is stacked, so only
      // fade the copy (moving the photo would slide it over the stats).
      mm.add("(min-width: 821px)", () => {
        gsap.to(copyRef.current, {
          y: -90,
          opacity: 0.15,
          ease: "none",
          scrollTrigger: hero,
        });
        gsap.to(visualRef.current, {
          y: 120,
          scale: 0.94,
          ease: "none",
          scrollTrigger: hero,
        });
        gsap.to(statsRef.current, {
          y: -50,
          opacity: 0,
          ease: "none",
          scrollTrigger: hero,
        });
      });
      mm.add("(max-width: 820px)", () => {
        gsap.to(copyRef.current, {
          y: -40,
          opacity: 0.3,
          ease: "none",
          scrollTrigger: { ...hero, end: "40% top" },
        });
      });

      gsap.to(".hx-hero-sky", {
        yPercent: 18,
        ease: "none",
        scrollTrigger: hero,
      });

      // Phones drift at different speeds
      gsap.utils.toArray(".phone").forEach((phone, index) => {
        gsap.fromTo(
          phone,
          { y: 60 + index * 30 },
          {
            y: -40 - index * 30,
            ease: "none",
            scrollTrigger: {
              trigger: ".hx-phones",
              start: "top bottom",
              end: "bottom top",
              scrub: 1,
            },
          },
        );
      });

      // Photos inside cards slowly zoom out as they pass
      gsap.utils.toArray(".signals-face, .hx-cta-face").forEach((image) => {
        gsap.fromTo(
          image,
          { scale: 1.15 },
          {
            scale: 1,
            ease: "none",
            scrollTrigger: {
              trigger: image.parentElement,
              start: "top bottom",
              end: "bottom top",
              scrub: 1,
            },
          },
        );
      });
    }, pageRef);

    return () => {
      mm.revert();
      ctx.revert();
    };
  }, []);

  // Soft parallax on the hero visual that follows the pointer
  function handlePointerMove(event) {
    const hero = heroRef.current;
    if (!hero || event.pointerType === "touch") return;

    const rect = hero.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;

    hero.style.setProperty("--mx", x.toFixed(3));
    hero.style.setProperty("--my", y.toFixed(3));
  }

  function handlePointerLeave() {
    heroRef.current?.style.setProperty("--mx", 0);
    heroRef.current?.style.setProperty("--my", 0);
  }

  // Spotlight that follows the pointer on bento cards
  function handleCardMove(event) {
    const card = event.currentTarget;
    const rect = card.getBoundingClientRect();
    card.style.setProperty("--px", `${event.clientX - rect.left}px`);
    card.style.setProperty("--py", `${event.clientY - rect.top}px`);
  }

  const step = STEPS[activeStep];

  return (
    <div className="hx-page" ref={pageRef}>
      {/* ================= HERO ================= */}
      <section
        className="hx-hero"
        ref={heroRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <div className="hx-hero-sky" aria-hidden="true">
          <span className="sky-glow sky-glow-one"></span>
          <span className="sky-glow sky-glow-two"></span>
          <span className="sky-cloud"></span>
        </div>

        <div className="hx-hero-inner">
          <div className="hx-hero-copy" ref={copyRef}>
            <span className="hx-pill">
              <span className="pill-dot"></span>
              AI-assisted skin education
            </span>

            <h1 className="hx-title" aria-label="Smarter skin starts here.">
              {["Smarter", "skin", "starts", "here."].map((word) => (
                <span className="word" key={word} aria-hidden="true">
                  {word}
                </span>
              ))}
            </h1>

            <p className="hx-lead">
              Upload a photo, compare three AI models, and discover skincare
              ingredients matched to what they see.
            </p>

            <div className="hx-actions">
              <Link to="/analysis" className="hx-btn hx-btn-light">
                Start skin analysis
                <span className="hx-btn-icon" aria-hidden="true">
                  →
                </span>
              </Link>
              <Link to="/questionnaire" className="hx-btn hx-btn-ghost">
                Take the questionnaire
              </Link>
            </div>
          </div>

          {/* Visual: portrait inside a scanning frame */}
          <div className="hx-parallax" ref={visualRef}>
            <div className="hx-hero-visual">
              <div className="hx-portrait">
                <span className="portrait-glow" aria-hidden="true"></span>
                <img
                  src={HERO_PHOTO}
                  alt="Woman with glowing skin touching her cheek"
                  className="hx-face"
                />
              </div>

              <div className="hx-scan-frame" aria-hidden="true">
                <span className="scan-corner tl"></span>
                <span className="scan-corner tr"></span>
                <span className="scan-corner bl"></span>
                <span className="scan-corner br"></span>
                <span className="hx-scan-line"></span>
                <span className="hx-scan-label">Analyzing your skin</span>
              </div>

              <span className="hx-dot dot-one" aria-hidden="true"></span>
              <span className="hx-dot dot-two" aria-hidden="true"></span>

              <div className="hx-chip chip-one" aria-hidden="true">
                <span className="chip-icon">◉</span>
                <div>
                  <strong>Redness analysis</strong>
                  <small>Top-3 predictions</small>
                </div>
              </div>

              <div className="hx-chip chip-two" aria-hidden="true">
                <span className="chip-icon">✦</span>
                <div>
                  <strong>Ingredient match</strong>
                  <small>Matched to your result</small>
                </div>
              </div>
            </div>
          </div>

          <dl className="hx-stats" ref={statsRef}>
            {HERO_STATS.map((stat) => (
              <div key={stat.label}>
                <dt>{stat.label}</dt>
                <dd>
                  {/* Final value in the markup; the intro counts up to it */}
                  <span className="hx-count">
                    {formatStat(stat, stat.value)}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <a className="hx-scroll" href="#how-it-works">
          <span className="mouse">
            <span></span>
          </span>
          Scroll to explore
        </a>
      </section>

      {/* ================= MARQUEE ================= */}
      <div
        className="hx-marquee"
        aria-label="Skin concerns SkinSense can recognize"
      >
        <div className="hx-marquee-track">
          {[0, 1].map((copy) => (
            <div
              className="hx-marquee-group"
              key={copy}
              aria-hidden={copy === 1}
            >
              {CONCERNS.map((concern) => (
                <span key={concern}>
                  {concern}
                  <i>✦</i>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ================= HOW IT WORKS ================= */}
      <section className="hx-section" id="how-it-works">
        <h2 className="hx-heading hx-reveal">Scan your skin in seconds</h2>

        <div
          className="hx-steps hx-reveal"
          role="tablist"
          aria-label="How it works"
        >
          {STEPS.map((item, index) => (
            <button
              type="button"
              role="tab"
              key={item.key}
              aria-selected={index === activeStep}
              className={`hx-step-tab ${index === activeStep ? "active" : ""}`}
              onClick={() => {
                setActiveStep(index);
                setAutoPlay(false);
              }}
            >
              <span className="tab-icon">{item.icon}</span>
              {item.label}
              {index === activeStep && autoPlay && (
                <span className="tab-timer" key={activeStep}></span>
              )}
            </button>
          ))}
        </div>

        <div className="hx-scan-grid">
          <div className="hx-phones hx-reveal">
            <p className="hx-phones-title">Get your routine</p>

            <div className="phone phone-back">
              <div className="phone-notch"></div>
              <div className="phone-screen">
                <div className="phone-screen-body">
                  <p className="phone-kicker">SkinSense</p>
                  <p className="phone-title phone-title-big">
                    Your skin routine is ready
                  </p>
                  <img src={CALM_PHOTO} alt="" className="phone-face" />
                </div>
              </div>
            </div>

            <div className="phone phone-front">
              <div className="phone-notch"></div>
              <div className="phone-screen">
                <PhoneScreen step={step.key} />
              </div>
            </div>
          </div>

          <div className="hx-scan-copy hx-reveal">
            <p className="hx-statement">
              Smarter skincare starts here.{" "}
              <span>
                SkinSense helps you understand your skin with care that evolves
                with you.
              </span>
            </p>

            <div className="hx-step-detail" key={step.key}>
              <span className="step-index">
                0{activeStep + 1} / 0{STEPS.length}
              </span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </div>

            <Link to="/analysis" className="hx-btn hx-btn-dark">
              Explore analysis
              <span className="hx-btn-icon" aria-hidden="true">
                →
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* ================= BENTO ================= */}
      <section className="hx-section">
        <h2 className="hx-heading hx-reveal">
          Your skin's personal
          <br />
          intelligence platform
        </h2>

        <div className="hx-bento">
          {/* Models */}
          <Link
            to="/about"
            className="bento-card bento-models hx-reveal"
            onPointerMove={handleCardMove}
          >
            <div className="bento-head">
              <h3>Three models, one fair test</h3>
              <p>Validation macro-F1 on the same split</p>
            </div>
            <div className="model-bars">
              {MODEL_SCORES.map((model, index) => (
                <div
                  className="model-bar"
                  key={model.name}
                  style={{ "--i": index }}
                >
                  <div className="model-bar-label">
                    <span>{model.name}</span>
                    <b>{model.score.toFixed(1)}%</b>
                  </div>
                  <div className="model-bar-track">
                    <i style={{ "--w": `${model.score}%` }}></i>
                  </div>
                </div>
              ))}
            </div>
            <span className="bento-link">Meet the models ↗</span>
          </Link>

          {/* Skin signals */}
          <Link
            to="/analysis"
            className="bento-card bento-signals hx-reveal"
            onPointerMove={handleCardMove}
          >
            <img src={SIGNALS_PHOTO} alt="" className="signals-face" />
            <span className="signal-heart one">♥</span>
            <span className="signal-heart two">♥</span>
            <div className="bento-head on-image">
              <h3>Daily skin signals</h3>
              <p>Upload a photo to begin</p>
            </div>
          </Link>

          {/* Ingredient checker */}
          <Link
            to="/ingredient-checker"
            className="bento-card bento-chat hx-reveal"
            onPointerMove={handleCardMove}
          >
            <div className="bento-head">
              <h3>Ingredient checker</h3>
              <p>Paste any product list</p>
            </div>
            <div className="chat">
              <span className="bubble user">Niacinamide, Fragrance…</span>
              <span className="bubble bot">
                <b className="ok">●</b> Niacinamide · suitable
              </span>
              <span className="bubble bot">
                <b className="warn">●</b> Fragrance · use with caution
              </span>
              <span className="bubble typing">
                <i></i>
                <i></i>
                <i></i>
              </span>
            </div>
          </Link>

          {/* Confidence gauge */}
          <Link
            to="/analysis"
            className="bento-card bento-gauge hx-reveal"
            onPointerMove={handleCardMove}
          >
            <div className="bento-head">
              <h3>Confidence, not certainty</h3>
              <p>
                Results below 90% confidence are clearly marked as uncertain
              </p>
            </div>
            <svg className="gauge" viewBox="0 0 220 120" aria-hidden="true">
              <defs>
                <linearGradient id="gaugeGradient" x1="0" x2="1">
                  <stop offset="0%" stopColor="#ffdec9" />
                  <stop offset="55%" stopColor="#ffc9f4" />
                  <stop offset="100%" stopColor="#8c8dc6" />
                </linearGradient>
              </defs>
              <path
                className="gauge-track"
                d="M 20 110 A 90 90 0 0 1 200 110"
              />
              <path
                className="gauge-fill"
                d="M 20 110 A 90 90 0 0 1 200 110"
                pathLength="100"
              />
              {Array.from({ length: 21 }).map((_, index) => {
                const angle = Math.PI - (index / 20) * Math.PI;
                const x1 = 110 + Math.cos(angle) * 72;
                const y1 = 110 - Math.sin(angle) * 72;
                const x2 = 110 + Math.cos(angle) * (index % 5 === 0 ? 62 : 66);
                const y2 = 110 - Math.sin(angle) * (index % 5 === 0 ? 62 : 66);
                return (
                  <line
                    key={index}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    className="gauge-tick"
                  />
                );
              })}
              <g className="gauge-needle">
                <line x1="110" y1="110" x2="110" y2="48" />
                <circle cx="110" cy="110" r="6" />
              </g>
            </svg>
            <div className="gauge-labels">
              <span>0%</span>
              <b>90% threshold</b>
              <span>100%</span>
            </div>
          </Link>

          {/* Questionnaire */}
          <Link
            to="/questionnaire"
            className="bento-card bento-quiz hx-reveal"
            onPointerMove={handleCardMove}
          >
            <div className="bento-head">
              <h3>Know your skin type</h3>
              <p>A short questionnaire, no photo needed</p>
            </div>
            <div className="quiz-chips">
              {["Oily", "Dry", "Combination", "Normal", "Sensitive"].map(
                (type, index) => (
                  <span key={type} style={{ "--i": index }}>
                    {type}
                  </span>
                ),
              )}
            </div>
            <span className="bento-link">Start questionnaire ↗</span>
          </Link>
        </div>
      </section>

      {/* ================= CTA ================= */}
      <section className="hx-cta hx-reveal">
        <div className="hx-cta-glow" aria-hidden="true"></div>
        <img
          src={CALM_PHOTO}
          alt=""
          className="hx-cta-face"
          aria-hidden="true"
        />
        <h2>
          Start understanding
          <br />
          <span>your skin today.</span>
        </h2>
        <Link to="/analysis" className="hx-btn hx-btn-dark">
          Analyze my skin
          <span className="hx-btn-icon" aria-hidden="true">
            →
          </span>
        </Link>
      </section>

      <p className="hx-disclaimer">
        SkinSense provides experimental AI-assisted results and general skincare
        education. It is not a medical diagnosis or a substitute for
        professional medical advice.
      </p>
    </div>
  );
}
