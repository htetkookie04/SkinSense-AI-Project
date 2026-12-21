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

  const teamMembers = [
    { pfName: "Sil", role: "Project Planning" },
    { pfName: "JM", role: "Data Preparation" },
    { pfName: "Kookie", role: "Model Development" },
    { pfName: "Laven", role: "Model Evaluation" },
    { pfName: "Revy", role: "Application Development" },
    { pfName: "ZL Htoo", role: "Quality & Compliance" },
    { pfName: "Freddy", role: "Documentation" },
    { pfName: "Julip", role: "Final Delivery" },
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
    <main className="about-page">
      {/* Page Heading */}
      <section className="about-hero">
        <span className="about-eyebrow">GET TO KNOW US</span>

        <h1>
          About <span>SkinSense</span>
        </h1>

        <p>Understand your skin. Discover better skincare.</p>
      </section>

      {/* Project Introduction */}
      <section className="about-project">
        <span className="about-section-label">01 / INTRODUCTION</span>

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

      {/* Our Team */}
      <section className="about-team">
        <div className="about-section-heading">
          <span className="about-eyebrow">
            02 / THE PEOPLE BEHIND SKINSENSE
          </span>

          <h2>Meet Our Team</h2>

          <p>Eight team members working together to bring SkinSense to life.</p>
        </div>

        <div className="about-team-grid">
          {teamMembers.map((member, index) => (
            <article className="about-team-card" key={member.pfName}>
              <div className="about-team-number">
                {String(index + 1).padStart(2, "0")}
              </div>

              <h3>{member.pfName}</h3>

              <span className="about-team-role">{member.role}</span>
            </article>
          ))}
        </div>
      </section>

      {/* AI Models */}
      <section className="about-models">
        <div className="about-section-heading">
          <span className="about-eyebrow">03 / OUR TECHNOLOGY</span>

          <h2>AI Models</h2>

          <p>
            SkinSense includes three machine learning models for skin condition
            classification.
          </p>
        </div>

        <div className="about-model-grid">
          {models.map((model, index) => (
            <article className="about-model-card" key={model.name}>
              <div className="about-model-top">
                <span className="about-model-number">0{index + 1}</span>

                <span className="about-model-tag">{model.tag}</span>
              </div>

              <h3>{model.name}</h3>

              <p className="about-algorithm">
                <strong>Algorithm:</strong>
                <br />
                {model.algorithm}
              </p>

              <p className="about-model-description">{model.description}</p>

              <div className="about-model-metric">
                <span>EVALUATION</span>
                <strong>{model.metric}</strong>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Supported Skin Conditions */}
      <section className="about-info-section">
        <span className="about-section-label">04 / CLASSIFICATION</span>

        <h2>✨ Supported Skin Conditions</h2>

        <p className="about-muted">
          The current classification system recognizes five categories:
        </p>

        <ul className="about-condition-list">
          {skinConditions.map((condition, index) => (
            <li key={condition}>
              <span className="about-list-number">0{index + 1}</span>

              <span>{condition}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Limitations */}
      <section className="about-info-section about-limitations">
        <span className="about-section-label">05 / IMPORTANT INFORMATION</span>

        <h2>ⓘ Limitations</h2>

        <p className="about-muted">
          Important information about using SkinSense.
        </p>

        <ul className="about-limitation-list">
          {limitations.map((limitation) => (
            <li key={limitation}>
              <span className="about-bullet">•</span>
              <span>{limitation}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Medical Disclaimer */}
      <section className="about-disclaimer">
        <p>
          SkinSense is an educational project. Please consult a qualified
          healthcare professional for medical concerns.
        </p>
      </section>
    </main>
  );
}
