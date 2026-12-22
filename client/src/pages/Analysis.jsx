import { useState, useEffect, useRef } from "react";
import { toast } from "../lib/notify";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { Link } from "react-router-dom";
import API from "../services/api";
import "./Analysis.css";

const STATUS_ICONS = { suitable: "✓", caution: "!" };

// Skin profile saved by the questionnaire, if the user has taken it
function readSkinProfile() {
  try {
    const profile = JSON.parse(localStorage.getItem("skinSenseProfile"));
    if (!profile?.skinType) return null;
    return {
      skinType: profile.skinType,
      isSensitive: profile.sensitivity?.toLowerCase() === "sensitive",
    };
  } catch {
    return null;
  }
}

// Suitable or use-with-care for this user's skin type and sensitivity
function ingredientStatus(ingredient, profile) {
  if (!profile) return { status: "suitable", label: "Recommended" };

  const type = profile.skinType.toLowerCase();
  const cautionFor = (ingredient.cautionFor || []).map((item) =>
    item.toLowerCase(),
  );

  if (cautionFor.includes(type)) {
    return {
      status: "caution",
      label: "Use with care",
      verdict: `Use with care on ${type} skin.`,
    };
  }
  if (profile.isSensitive && cautionFor.includes("sensitive")) {
    return {
      status: "caution",
      label: "Use with care",
      verdict: "Use with care on sensitive skin.",
    };
  }
  return {
    status: "suitable",
    label: "Suitable",
    verdict: `Suitable for your ${type}${profile.isSensitive ? ", sensitive" : ""} skin.`,
  };
}

export default function Analysis() {
  const [skinProfile] = useState(readSkinProfile);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [analysisResult, setAnalysisResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState("m3");
  const [visibleCount, setVisibleCount] = useState(6);
  const [expandedIngredients, setExpandedIngredients] = useState([]);
  const [modelDropdownOpen, setModelDropdownOpen] = useState(false);

  const modelDropdownRef = useRef(null);
  const resultRef = useRef(null);

  const models = {
    m1: {
      name: "M1 - SVM (RBF)",
      description:
        "Traditional machine learning model using color and texture features.",
      score: "Validation Macro-F1: 63.47%",
    },
    m2: {
      name: "M2 - EfficientNet + Logistic Regression",
      description:
        "Uses EfficientNet feature extraction with Logistic Regression.",
      score: "Validation Macro-F1: 79.00%",
    },
    m3: {
      name: "M3 - EfficientNet-B0",
      description:
        "Fine-tuned deep learning model with the highest confirmed validation performance.",
      score: "Validation Macro-F1: 87.57%",
    },
  };

  const modelOptions = [
    { value: "m1", label: "M1 - SVM (RBF)" },
    {
      value: "m2",
      label: "M2 - EfficientNet + Logistic Regression",
    },
    {
      value: "m3",
      label: "M3 - EfficientNet-B0",
      recommended: true,
    },
  ];

  const selectedModelOption = modelOptions.find(
    (option) => option.value === selectedModel,
  );

  // Close dropdown when clicking outside or pressing Escape
  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        modelDropdownRef.current &&
        !modelDropdownRef.current.contains(event.target)
      ) {
        setModelDropdownOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setModelDropdownOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  // Clean up preview URL
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  // Scroll reveal animation for dynamically rendered sections
  useEffect(() => {
    const elements = document.querySelectorAll(
      ".analysis-page .analysis-reveal:not(.visible)",
    );

    if (!("IntersectionObserver" in window)) {
      elements.forEach((element) => element.classList.add("visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 },
    );

    elements.forEach((element) => observer.observe(element));

    return () => observer.disconnect();
  }, [analysisResult, visibleCount]);

  // Handle image selection
  function handleFile(event) {
    const selected = event.target.files?.[0];

    if (!selected) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(selected.type)) {
      toast.warning("Please select a JPG, PNG, or WEBP image.");
      event.target.value = "";
      return;
    }

    if (selected.size > 5 * 1024 * 1024) {
      toast.warning("Image size must be less than 5MB.");
      event.target.value = "";
      return;
    }

    setFile(selected);
    setPreview(URL.createObjectURL(selected));
    setImageUrl("");
    setAnalysisResult(null);
    setVisibleCount(6);
    setExpandedIngredients([]);

    toast.info("Image selected successfully!");
  }

  // Remove selected image
  function handleRemoveImage() {
    setFile(null);
    setPreview("");
    setImageUrl("");
    setAnalysisResult(null);
    setVisibleCount(6);
    setExpandedIngredients([]);

    const fileInput = document.getElementById("skin-image");

    if (fileInput) fileInput.value = "";

    toast.info("Image removed successfully!");
  }

  // Change AI model
  function handleModelChange(model) {
    if (!models[model]) return;

    setSelectedModel(model);
    setImageUrl("");
    setAnalysisResult(null);
    setVisibleCount(6);
    setExpandedIngredients([]);

    toast.info(`${models[model].name} selected.`);
  }

  // Upload and analyze image
  async function handleUpload() {
    if (!file) {
      toast.warning("Please choose an image first.");
      return;
    }

    try {
      setLoading(true);

      const formData = new FormData();
      formData.append("image", file);
      formData.append("model", selectedModel);

      const response = await API.post("/analysis/upload", formData);

      const result = response.data.data;

      setImageUrl(result.imageUrl);
      setAnalysisResult(result);
      setVisibleCount(6);
      setExpandedIngredients([]);

      if (result.faceDetected === false) {
        toast.warning("Image analyzed, but no face was detected.");
      } else {
        toast.success("Image analyzed successfully!");
      }

      setTimeout(() => {
        resultRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 150);
    } catch (error) {
      console.error("Analysis error:", error);
      console.error("Backend response:", error.response?.data);

      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Image analysis failed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  // Format prediction class
  function formatCondition(condition) {
    if (!condition) return "Unknown";

    return condition
      .replaceAll("_", " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  }

  const prediction = analysisResult?.prediction;
  const recommendations = (analysisResult?.recommendations || []).map(
    (ingredient) => ({
      ...ingredient,
      ...ingredientStatus(ingredient, skinProfile),
    }),
  );
  const cautionNames = recommendations
    .filter((item) => item.status === "caution")
    .map((item) => item.name);
  const suitableCount = recommendations.length - cautionNames.length;

  const resultModel =
    models[analysisResult?.selectedModel] || models[selectedModel];

  return (
    <main className="analysis-page">
      {/* PAGE HEADER */}
      <header className="analysis-header analysis-reveal">
        <span className="analysis-eyebrow">
          <span className="analysis-eyebrow-dot" />
          SKINSENSE AI EXPERIENCE
        </span>

        <h1>
          Understand Your Skin,
          <span className="analysis-gradient-text"> Naturally.</span>
        </h1>

        <p>
          Upload a clear face image to explore an AI-assisted skin analysis and
          discover skincare ingredients that may suit your skin concern.
        </p>
      </header>

      {/* UPLOAD SECTION */}
      <section className="analysis-upload-section analysis-reveal">
        <div className="analysis-section-heading">
          <div className="analysis-heading-icon">✿</div>

          <div>
            <h2>Skin Image Analysis</h2>
            <p>Choose your AI model and upload a face image.</p>
          </div>
        </div>

        <div className="analysis-controls">
          {/* MODEL SELECTION */}
          <div className="analysis-model-control">
            <label className="analysis-label">Select AI Model</label>

            <div className="model-dropdown" ref={modelDropdownRef}>
              <button
                type="button"
                className={`model-dropdown-trigger ${
                  modelDropdownOpen ? "active" : ""
                }`}
                onClick={() => setModelDropdownOpen((previous) => !previous)}
                disabled={loading}
                aria-expanded={modelDropdownOpen}
                aria-haspopup="listbox"
                aria-label="Select AI model"
              >
                <span className="model-trigger-content">
                  {selectedModelOption?.label}

                  {selectedModelOption?.recommended && (
                    <span className="model-trigger-badge">★ Recommended</span>
                  )}
                </span>

                <span
                  className={`model-chevron ${
                    modelDropdownOpen ? "rotated" : ""
                  }`}
                >
                  ▾
                </span>
              </button>

              {modelDropdownOpen && (
                <div
                  className="model-dropdown-menu"
                  role="listbox"
                  aria-label="Available AI models"
                >
                  {modelOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      role="option"
                      aria-selected={selectedModel === option.value}
                      className={`model-dropdown-option ${
                        selectedModel === option.value ? "selected" : ""
                      }`}
                      onClick={() => {
                        handleModelChange(option.value);
                        setModelDropdownOpen(false);
                      }}
                    >
                      <span className="model-option-content">
                        <span>{option.label}</span>

                        {option.recommended && (
                          <span className="recommended-badge">
                            ★ Recommended
                          </span>
                        )}
                      </span>

                      {selectedModel === option.value && (
                        <span className="model-check">✓</span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* MODEL INFORMATION */}
            <div
              className={`analysis-model-info ${
                selectedModel === "m3" ? "recommended-model" : ""
              }`}
            >
              <div className="analysis-model-info-top">
                <strong>{models[selectedModel].name}</strong>

                {selectedModel === "m3" && (
                  <span className="analysis-recommended-tag">
                    ★ Recommended
                  </span>
                )}
              </div>

              <p>{models[selectedModel].description}</p>
              <small>{models[selectedModel].score}</small>
            </div>
          </div>

          {/* IMAGE UPLOAD */}
          <div className="analysis-image-control">
            <label htmlFor="skin-image" className="analysis-label">
              Choose a face image
            </label>

            <div className="analysis-upload-area">
              {!preview ? (
                <label htmlFor="skin-image" className="analysis-dropzone">
                  <span className="analysis-upload-icon">↑</span>
                  <strong>Upload your skin image</strong>
                  <span>Click to browse JPG, PNG, or WEBP</span>
                  <small>Maximum file size: 5MB</small>
                </label>
              ) : (
                <div className="analysis-preview-wrapper">
                  <button
                    type="button"
                    className="analysis-remove-image"
                    onClick={handleRemoveImage}
                    disabled={loading}
                    aria-label="Remove selected image"
                    title="Remove image"
                  >
                    <FontAwesomeIcon icon={faXmark} />
                  </button>

                  <img
                    src={preview}
                    alt="Selected face image"
                    className="analysis-preview-image"
                  />

                  <div className="analysis-preview-caption">
                    <span>✓</span>
                    Image ready for analysis
                  </div>
                </div>
              )}
            </div>

            <input
              id="skin-image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFile}
              disabled={loading}
              className="analysis-file-input"
            />

            {file && (
              <p className="analysis-filename">
                Selected: <strong>{file.name}</strong>
              </p>
            )}
          </div>
        </div>

        {/* ANALYZE BUTTON */}
        <div className="analysis-action-area">
          <button
            className="analysis-submit-button"
            type="button"
            onClick={handleUpload}
            disabled={loading || !file}
          >
            {loading ? (
              <>
                <span className="analysis-spinner" />
                Analyzing your image...
              </>
            ) : (
              <>
                Analyze My Skin
                <span>→</span>
              </>
            )}
          </button>

          <p className="analysis-upload-note">
            Your image is used for the current analysis. Results are
            experimental and not a medical diagnosis.
          </p>
        </div>
      </section>

      {/* ANALYSIS RESULT */}
      {prediction && (
        <section
          className="analysis-result-section analysis-reveal"
          ref={resultRef}
        >
          <div className="analysis-section-heading">
            <div className="analysis-heading-icon">✧</div>

            <div>
              <span className="analysis-result-tag">ANALYSIS COMPLETE</span>
              <h2>Your Analysis Result</h2>
            </div>
          </div>

          <div className="analysis-result-content">
            <div className="analysis-condition">
              <span>Predicted skin concern</span>
              <h3>{formatCondition(prediction.predicted_class)}</h3>
            </div>

            <div className="analysis-result-details">
              <div className="analysis-detail-box">
                <span>Selected Model</span>
                <strong>{resultModel.name}</strong>
              </div>

              <div className="analysis-detail-box">
                <span>Model Probability</span>
                <strong>
                  {prediction.confidence != null
                    ? `${(prediction.confidence * 100).toFixed(2)}%`
                    : "Not available"}
                </strong>
              </div>
            </div>

            {prediction.confidence == null && (
              <p className="analysis-muted-message">
                Confidence percentage is not available for M1 because its SVM
                decision scores are not calibrated probabilities.
              </p>
            )}

            {analysisResult.faceDetected === false && (
              <p className="analysis-warning">
                No face was detected in this image. If it is not a clear photo
                of facial skin, please ignore this result.
              </p>
            )}

            {prediction.is_uncertain === true && (
              <p className="analysis-warning">
                The prediction is uncertain. Please try a clearer face image.
                This result may not be reliable.
              </p>
            )}

            {prediction.is_uncertain === false && (
              <p className="analysis-success-message">
                The model returned a prediction above its configured uncertainty
                threshold.
              </p>
            )}

            {/* TOP 3 PREDICTIONS */}
            {prediction.top_3?.length > 0 && (
              <div className="analysis-top-predictions">
                <h3>Top 3 Predictions</h3>

                {prediction.top_3.map((item, index) => {
                  const percentage =
                    item.confidence != null ? item.confidence * 100 : null;

                  return (
                    <div
                      className="analysis-prediction-item"
                      key={`${item.class_name}-${index}`}
                    >
                      <div className="analysis-prediction-label">
                        <span>
                          {index + 1}. {formatCondition(item.class_name)}
                        </span>

                        <strong>
                          {percentage != null
                            ? `${percentage.toFixed(2)}%`
                            : item.decision_score != null
                              ? `Score: ${item.decision_score.toFixed(3)}`
                              : "N/A"}
                        </strong>
                      </div>

                      {percentage != null && (
                        <div className="analysis-progress-track">
                          <div
                            className="analysis-progress-fill"
                            style={{
                              width: `${Math.min(
                                Math.max(percentage, 0),
                                100,
                              )}%`,
                            }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* ANALYZED IMAGE */}
            {imageUrl && (
              <div className="analysis-saved-image">
                <h3>Analyzed Image</h3>
                <img src={imageUrl} alt="Analyzed face" />
              </div>
            )}
          </div>
        </section>
      )}

      {/* INGREDIENT RECOMMENDATIONS */}
      {prediction && (
        <section className="analysis-recommendations analysis-reveal">
          <div className="analysis-recommendation-heading">
            <span className="analysis-eyebrow">YOUR SKINCARE GUIDE</span>

            <h2>Recommended Skincare Ingredients</h2>

            <p>
              Key ingredients for the predicted concern, most important first.
            </p>
          </div>

          {recommendations.length === 0 ? (
            <p className="analysis-empty-message">
              No matching ingredients were found for this condition.
            </p>
          ) : (
            <>
              {/* Summary for the user's skin profile */}
              {skinProfile ? (
                <>
                  <div className="ingredient-summary">
                    {cautionNames.length > 0 && (
                      <span className="ingredient-summary-chip caution">
                        <i aria-hidden="true">!</i>
                        {cautionNames.length} Use with care
                      </span>
                    )}
                    <span className="ingredient-summary-chip suitable">
                      <i aria-hidden="true">✓</i>
                      {suitableCount} Suitable
                    </span>
                    <span className="analysis-profile-note">
                      For your {skinProfile.skinType.toLowerCase()}
                      {skinProfile.isSensitive ? ", sensitive" : ""} skin
                    </span>
                  </div>

                  {cautionNames.length > 0 && (
                    <p className="ingredient-caution-callout" role="note">
                      <i aria-hidden="true">!</i>
                      <span>
                        <b>Use with care:</b> {cautionNames.join(", ")}
                      </span>
                    </p>
                  )}
                </>
              ) : (
                <p className="analysis-profile-prompt">
                  Want to know which ones suit your skin type?{" "}
                  <Link to="/questionnaire">Take the skin questionnaire →</Link>
                </p>
              )}

              <div className="analysis-ingredient-grid">
                {recommendations
                  .slice(0, visibleCount)
                  .map((ingredient, index) => {
                    const isExpanded = expandedIngredients.includes(index);

                    return (
                      <article
                        className={`analysis-ingredient-card analysis-reveal ${ingredient.status}`}
                        key={`${ingredient.name}-${index}`}
                        style={{
                          "--card-index": index,
                        }}
                      >
                        <div className="analysis-ingredient-top">
                          <div className="analysis-ingredient-number">
                            {String(index + 1).padStart(2, "0")}
                          </div>

                          <span
                            className={`ingredient-status ${ingredient.status}`}
                          >
                            <i aria-hidden="true">
                              {STATUS_ICONS[ingredient.status]}
                            </i>
                            {ingredient.label}
                          </span>
                        </div>

                        <h3>{ingredient.name}</h3>

                        {ingredient.verdict && (
                          <p className="ingredient-verdict">
                            {ingredient.verdict}
                          </p>
                        )}

                        {ingredient.description && (
                          <p
                            className={`analysis-ingredient-text ${
                              isExpanded ? "expanded" : ""
                            }`}
                          >
                            {ingredient.description}
                          </p>
                        )}

                        {ingredient.benefits && (
                          <>
                            <strong className="analysis-benefit-label">
                              Benefits
                            </strong>

                            <p
                              className={`analysis-ingredient-text ${
                                isExpanded ? "expanded" : ""
                              }`}
                            >
                              {ingredient.benefits}
                            </p>
                          </>
                        )}

                        <div
                          className={`analysis-extra-details ${
                            isExpanded ? "expanded" : ""
                          }`}
                        >
                          {ingredient.suitableFor?.length > 0 && (
                            <div>
                              <strong>Suitable for</strong>
                              <p>{ingredient.suitableFor.join(", ")}</p>
                            </div>
                          )}

                          {ingredient.whoShouldAvoid?.length > 0 && (
                            <div>
                              <strong>Use with caution</strong>
                              <p>{ingredient.whoShouldAvoid.join(", ")}</p>
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          className="analysis-read-more"
                          onClick={() =>
                            setExpandedIngredients((previous) =>
                              isExpanded
                                ? previous.filter((item) => item !== index)
                                : [...previous, index],
                            )
                          }
                        >
                          {isExpanded ? "Show less ↑" : "Read more ↓"}
                        </button>
                      </article>
                    );
                  })}
              </div>

              {/* LOAD MORE */}
              {visibleCount < recommendations.length && (
                <div className="analysis-load-more-wrapper">
                  <button
                    type="button"
                    className="analysis-load-more"
                    onClick={() => setVisibleCount((previous) => previous + 6)}
                  >
                    Load More Ingredients
                    <span>↓</span>
                  </button>
                </div>
              )}

              <p className="analysis-count">
                Showing {Math.min(visibleCount, recommendations.length)} of{" "}
                {recommendations.length} ingredients
              </p>
            </>
          )}
        </section>
      )}

      {/* MEDICAL DISCLAIMER */}
      <p className="analysis-disclaimer">
        SkinSense is for educational purposes only and does not provide a
        medical diagnosis. Ingredient information is based on the available
        dataset. Always check ingredient suitability and consult a qualified
        professional when needed.
      </p>
    </main>
  );
}
