export default function About() {
  const models = [
    {
      name: "M1 - SVM",
      algorithm: "Support Vector Machine (RBF)",
      description:
        "Uses color histograms, channel statistics, and texture features to classify skin conditions.",
      metric: "Macro-F1: 0.6347",
      tag: "Traditional Machine Learning",
    },
    {
      name: "M2 - Logistic Regression",
      algorithm: "EfficientNet-B0 + Logistic Regression",
      description:
        "Uses visual features extracted from EfficientNet-B0 with a Logistic Regression classifier.",
      metric: "Metric: To be confirmed",
      tag: "Feature Extraction",
    },
    {
      name: "M3 - EfficientNet-B0",
      algorithm: "Convolutional Neural Network",
      description:
        "Uses deep learning to analyze facial skin images and classify skin conditions.",
      metric: "Macro-F1: 0.8757",
      tag: "Deep Learning",
    },
  ];

  const skinConditions = [
    "Acne and blemishes",
    "Dark spots and pigmentation",
    "Dry and flaky skin",
    "Visible redness",
    "No obvious concern",
  ];

  const limitations = [
    "AI predictions are not medical diagnoses.",
    "Results may be affected by lighting, image quality, camera differences, and facial image conditions.",
    "The system recognizes only the five supported skin condition categories.",
    "Model performance may vary across different skin tones and image sources.",
    "Ingredient recommendations are based on the available knowledge base and are not guaranteed to be suitable for every individual.",
    "The application does not replace professional dermatological advice.",
  ];

  return (
    <main
      className="container"
      style={{
        paddingTop: 56,
        paddingBottom: 70,
        maxWidth: 1100,
      }}
    >
      {/* Page heading */}
      <section
        style={{
          padding: "45px 36px",
          borderRadius: 24,
          background:
            "linear-gradient(135deg, #e8f0e5 0%, #f4efe6 55%, #f8eae6 100%)",
          marginBottom: 32,
        }}
      >
        <span
          style={{
            color: "#56734f",
            fontSize: ".76rem",
            fontWeight: 800,
            letterSpacing: 2,
          }}
        >
          GET TO KNOW US
        </span>

        <h1 style={{ color: "#2f482c", margin: "12px 0" }}>About SkinSense</h1>

        <p style={{ color: "#64715e", margin: 0 }}>
          Understand your skin. Discover better skincare.
        </p>
      </section>

      {/* Project introduction */}
      <section className="panel" style={{ padding: "30px 36px" }}>
        <h2>🌿 Our Project</h2>

        <p>
          SkinSense is an AI-powered skincare information application designed
          to analyze facial skin images and provide educational information
          about skin conditions and skincare ingredients.
        </p>

        <p>
          It combines machine learning, image processing, and an ingredient
          knowledge base to help users better understand their skin.
        </p>
      </section>

      {/* AI Models */}
      <section style={{ marginTop: 36 }}>
        <div style={{ marginBottom: 22 }}>
          <span
            style={{
              color: "#56734f",
              fontSize: ".76rem",
              fontWeight: 800,
              letterSpacing: 2,
            }}
          >
            OUR TECHNOLOGY
          </span>

          <h2 style={{ color: "#304a2e", margin: "8px 0" }}>AI Models</h2>

          <p className="muted">
            SkinSense includes three machine learning models for skin condition
            classification.
          </p>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: 20,
            alignItems: "stretch",
          }}
        >
          {models.map((model, index) => (
            <article
              className="panel"
              key={model.name}
              style={{
                padding: 26,
                display: "flex",
                flexDirection: "column",
                minWidth: 0,
                minHeight: 320,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 8,
                  marginBottom: 22,
                  flexWrap: "wrap",
                }}
              >
                <span style={{ color: "#3f5e3a", fontWeight: 800 }}>
                  0{index + 1}
                </span>

                <span
                  style={{
                    background: "#e8f0e5",
                    color: "#56734f",
                    padding: "6px 10px",
                    borderRadius: 30,
                    fontSize: ".7rem",
                    fontWeight: 700,
                  }}
                >
                  {model.tag}
                </span>
              </div>

              <h3 style={{ color: "#304a2e", marginBottom: 16 }}>
                {model.name}
              </h3>

              <p style={{ marginBottom: 8 }}>
                <strong>Algorithm:</strong>
                <br />
                {model.algorithm}
              </p>

              <p style={{ flexGrow: 1 }}>{model.description}</p>

              <div
                style={{
                  padding: 14,
                  borderRadius: 13,
                  background: "linear-gradient(135deg, #edf3e9, #f5f2e9)",
                  marginTop: 10,
                }}
              >
                <span
                  style={{
                    display: "block",
                    color: "#8a9584",
                    fontSize: ".78rem",
                    fontWeight: 700,
                    marginBottom: 6,
                  }}
                >
                  EVALUATION
                </span>

                <strong style={{ color: "#3f5e3a" }}>{model.metric}</strong>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Supported skin conditions */}
      <section
        className="panel"
        style={{
          marginTop: 36,
          padding: "32px 42px",
          borderRadius: 22,
        }}
      >
        <h2>✨ Supported Skin Conditions</h2>

        <p className="muted">
          The current classification system recognizes five categories:
        </p>

        <ul
          style={{
            listStyle: "none",
            display: "flex",
            flexDirection: "column",
            gap: 12,
            margin: "22px 0 0",
            padding: "0 12px",
          }}
        >
          {skinConditions.map((condition, index) => (
            <li
              key={condition}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                padding: "14px 18px",
                borderRadius: 13,
                background: "rgba(232, 240, 229, 0.65)",
                border: "1px solid rgba(63, 94, 58, 0.08)",
                color: "#596653",
                lineHeight: 1.7,
                overflowWrap: "anywhere",
              }}
            >
              <span
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                  width: 30,
                  height: 30,
                  borderRadius: 10,
                  background: "#dce8d7",
                  color: "#3f5e3a",
                  fontSize: ".75rem",
                  fontWeight: 800,
                }}
              >
                0{index + 1}
              </span>

              <span>{condition}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Limitations */}
      <section
        className="panel"
        style={{
          marginTop: 32,
          padding: "32px 42px",
          borderRadius: 22,
        }}
      >
        <h2>ⓘ Limitations</h2>

        <p className="muted">Important information about using SkinSense.</p>

        <ul
          style={{
            listStyle: "none",
            display: "flex",
            flexDirection: "column",
            gap: 12,
            margin: "22px 0 0",
            padding: "0 12px",
          }}
        >
          {limitations.map((limitation) => (
            <li
              key={limitation}
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 16,
                padding: "14px 18px",
                borderRadius: 13,
                background: "rgba(248, 234, 230, 0.55)",
                border: "1px solid rgba(233, 183, 176, 0.18)",
                color: "#596653",
                lineHeight: 1.8,
                overflowWrap: "anywhere",
              }}
            >
              <span
                style={{
                  flexShrink: 0,
                  color: "#c17e75",
                  fontSize: "1.3rem",
                  lineHeight: 1.4,
                }}
              >
                •
              </span>

              <span>{limitation}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Medical disclaimer */}
      <section
        style={{
          display: "flex",
          alignItems: "flex-start",
          gap: 14,
          marginTop: 32,
          padding: "22px 26px",
          borderRadius: 18,
          background: "linear-gradient(120deg, #e8f0e5, #f4efe6)",
        }}
      >
        <span style={{ fontSize: "1.3rem" }}>💚</span>

        <p style={{ color: "#5d6e56", fontSize: ".9rem", margin: 0 }}>
          SkinSense is an educational project. Please consult a qualified
          healthcare professional for medical concerns.
        </p>
      </section>

      {/* Responsive adjustments */}
      <style>{`
        @media (max-width: 600px) {
          .container {
            padding-top: 30px !important;
          }

          .container > section.panel {
            padding: 23px 20px !important;
          }

          .container > section.panel ul {
            padding: 0 2px !important;
          }

          .container > section.panel ul li {
            padding: 12px !important;
            gap: 11px !important;
            font-size: .88rem;
          }

          .container > section:first-child {
            padding: 34px 24px !important;
          }
        }
      `}</style>
    </main>
  );
}
