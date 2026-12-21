import { useState, useEffect, useRef } from "react";
import { toast } from "react-toastify";
import API from "../services/api";

export default function Analysis() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [analysisResult, setAnalysisResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState("m3");
  const [visibleCount, setVisibleCount] = useState(3);

  // Custom dropdown states
  const [modelDropdownOpen, setModelDropdownOpen] = useState(false);
  const modelDropdownRef = useRef(null);

  // AI model information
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
      score: "Validation performance not yet confirmed.",
    },
    m3: {
      name: "M3 - EfficientNet-B0",
      description:
        "Fine-tuned deep learning model with the highest confirmed validation performance.",
      score: "Validation Macro-F1: 87.57%",
    },
  };

  // Dropdown options
  const modelOptions = [
    {
      value: "m1",
      label: "M1 - SVM (RBF)",
    },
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

  // Clean up preview URL when component unmounts
  useEffect(() => {
    return () => {
      if (preview) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  // 1. Handle image selection
  function handleFile(event) {
    const selected = event.target.files?.[0];

    if (!selected) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(selected.type)) {
      toast.warning("Please select a JPG, PNG, or WEBP image.");
      event.target.value = "";
      return;
    }

    setFile(selected);
    setPreview(URL.createObjectURL(selected));
    setImageUrl("");
    setAnalysisResult(null);
    setVisibleCount(3);

    toast.info("Image selected successfully!");
  }

  // 2. Remove selected image
  function handleRemoveImage() {
    setFile(null);
    setPreview("");
    setImageUrl("");
    setAnalysisResult(null);
    setVisibleCount(3);

    const fileInput = document.getElementById("skin-image");

    if (fileInput) {
      fileInput.value = "";
    }

    toast.info("Image removed successfully!");
  }

  // 3. Handle model selection
  function handleModelChange(model) {
    if (!models[model]) return;

    setSelectedModel(model);
    setImageUrl("");
    setAnalysisResult(null);
    setVisibleCount(3);

    toast.info(`${models[model].name} selected.`);
  }

  // 4. Upload image and analyze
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
      setVisibleCount(3);

      if (result.faceDetected === false) {
        toast.warning("Image analyzed, but no face was detected.");
      } else {
        toast.success("Image analyzed successfully!");
      }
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

  // 5. Format prediction class name
  function formatCondition(condition) {
    if (!condition) return "Unknown";

    return condition
      .replaceAll("_", " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  }

  // 6. Get analysis data
  const prediction = analysisResult?.prediction;
  const recommendations = analysisResult?.recommendations || [];

  return (
    <main
      className="container"
      style={{
        paddingTop: 56,
        maxWidth: 900,
      }}
    >
      <h1>Skin Image Analysis</h1>

      <p className="muted">
        Upload a clear face image to analyze your skin condition and discover
        suitable skincare ingredients.
      </p>

      {/* IMAGE UPLOAD SECTION */}
      <section className="panel">
        {/* CUSTOM AI MODEL SELECTION */}
        <label>
          <strong>Select AI Model</strong>
        </label>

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
              className={`model-chevron ${modelDropdownOpen ? "rotated" : ""}`}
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
                      <span className="recommended-badge">★ Recommended</span>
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
          style={{
            padding: 16,
            borderRadius: 10,
            background: selectedModel === "m3" ? "#eaf7ee" : "#f3f4f6",
            color: "#222",
            marginBottom: 24,
            border:
              selectedModel === "m3" ? "1px solid #86c99b" : "1px solid #ddd",
          }}
        >
          <strong>
            {models[selectedModel].name}

            {selectedModel === "m3" && (
              <span
                style={{
                  marginLeft: 8,
                  color: "#16803d",
                  fontSize: 13,
                }}
              >
                ⭐ Recommended
              </span>
            )}
          </strong>

          <p style={{ margin: "8px 0" }}>{models[selectedModel].description}</p>

          <small>{models[selectedModel].score}</small>
        </div>

        {/* IMAGE SELECTION */}
        <label htmlFor="skin-image">
          <strong>Choose a face image</strong>
        </label>

        <input
          id="skin-image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFile}
          disabled={loading}
          style={{
            display: "block",
            marginTop: 16,
          }}
        />

        {/* IMAGE PREVIEW */}
        {preview && (
          <div
            style={{
              position: "relative",
              display: "inline-block",
              marginTop: 20,
            }}
          >
            <button
              type="button"
              onClick={handleRemoveImage}
              disabled={loading}
              aria-label="Remove selected image"
              title="Remove image"
              style={{
                position: "absolute",
                top: 8,
                right: 8,
                width: 32,
                height: 32,
                border: "none",
                borderRadius: "50%",
                background: "#e53935",
                color: "#fff",
                fontSize: 23,
                cursor: "pointer",
              }}
            >
              ×
            </button>

            <img
              src={preview}
              alt="Selected face image"
              style={{
                display: "block",
                maxWidth: "100%",
                maxHeight: 360,
                objectFit: "contain",
                borderRadius: 12,
              }}
            />
          </div>
        )}

        {/* SELECTED FILENAME */}
        {file && <p className="muted">Selected: {file.name}</p>}

        {/* ANALYZE BUTTON */}
        <button
          className="button"
          type="button"
          onClick={handleUpload}
          disabled={loading || !file}
          style={{ marginTop: 12 }}
        >
          {loading ? "Analyzing..." : "Analyze Skin"}
        </button>
      </section>

      {/* AI ANALYSIS RESULT */}
      {prediction && (
        <section className="panel" style={{ marginTop: 28 }}>
          <h2>Analysis Result</h2>

          <p>
            <strong>Selected model: </strong>
            {models[analysisResult.selectedModel || selectedModel].name}
          </p>

          <h3>{formatCondition(prediction.predicted_class)}</h3>

          {/* CONFIDENCE */}
          {prediction.confidence != null ? (
            <p>
              <strong>Model probability: </strong>
              {(prediction.confidence * 100).toFixed(2)}%
            </p>
          ) : (
            <p className="muted">
              Confidence percentage is not available for M1 because its SVM
              decision scores are not calibrated probabilities.
            </p>
          )}

          {/* NO FACE WARNING */}
          {analysisResult.faceDetected === false && (
            <p role="alert" style={{ color: "#d97706" }}>
              No face was detected in this image. If it is not a clear photo of
              facial skin, please ignore this result.
            </p>
          )}

          {/* UNCERTAINTY WARNING */}
          {prediction.is_uncertain === true && (
            <p style={{ color: "#d97706" }}>
              The prediction is uncertain. Please try a clearer face image. This
              result may not be reliable.
            </p>
          )}

          {prediction.is_uncertain === false && (
            <p>
              The model returned a prediction above its configured uncertainty
              threshold.
            </p>
          )}

          {/* TOP 3 PREDICTIONS */}
          {prediction.top_3?.length > 0 && (
            <>
              <h4>Top 3 Predictions</h4>

              {prediction.top_3.map((item, index) => (
                <p key={`${item.class_name}-${index}`}>
                  {index + 1}. {formatCondition(item.class_name)}
                  {item.confidence != null
                    ? ` - ${(item.confidence * 100).toFixed(2)}%`
                    : item.decision_score != null
                      ? ` - Score: ${item.decision_score.toFixed(3)}`
                      : ""}
                </p>
              ))}
            </>
          )}

          {/* ANALYZED IMAGE */}
          {imageUrl && (
            <img
              src={imageUrl}
              alt="Analyzed face"
              style={{
                maxWidth: "100%",
                maxHeight: 300,
                objectFit: "contain",
                borderRadius: 12,
                marginTop: 12,
              }}
            />
          )}
        </section>
      )}

      {/* INGREDIENT RECOMMENDATIONS */}
      {prediction && (
        <section style={{ marginTop: 28 }}>
          <h2>Recommended Skincare Ingredients</h2>

          <p className="muted">
            Ingredients matched to the predicted skin concern using our
            ingredient dataset.
          </p>

          {recommendations.length === 0 ? (
            <p className="muted">
              No matching ingredients were found for this condition.
            </p>
          ) : (
            <>
              {/* INGREDIENT CARDS */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                  gap: 16,
                }}
              >
                {recommendations
                  .slice(0, visibleCount)
                  .map((ingredient, index) => (
                    <article
                      className="panel"
                      key={`${ingredient.name}-${index}`}
                    >
                      <h3>{ingredient.name}</h3>

                      {ingredient.description && (
                        <p>{ingredient.description}</p>
                      )}

                      {ingredient.benefits && (
                        <>
                          <strong>Benefits</strong>
                          <p>{ingredient.benefits}</p>
                        </>
                      )}

                      {ingredient.suitableFor?.length > 0 && (
                        <>
                          <strong>Suitable for</strong>
                          <p>{ingredient.suitableFor.join(", ")}</p>
                        </>
                      )}

                      {ingredient.whoShouldAvoid?.length > 0 && (
                        <>
                          <strong>Use with caution</strong>
                          <p>{ingredient.whoShouldAvoid.join(", ")}</p>
                        </>
                      )}

                      {ingredient.sourceUrl && (
                        <a
                          href={ingredient.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Learn more
                        </a>
                      )}
                    </article>
                  ))}
              </div>

              {/* LOAD MORE BUTTON */}
              {visibleCount < recommendations.length && (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    marginTop: 24,
                  }}
                >
                  <button
                    type="button"
                    className="button"
                    onClick={() => setVisibleCount((previous) => previous + 3)}
                  >
                    Load More
                  </button>
                </div>
              )}

              {/* INGREDIENT COUNT */}
              <p
                className="muted"
                style={{
                  textAlign: "center",
                  marginTop: 12,
                }}
              >
                Showing {Math.min(visibleCount, recommendations.length)} of{" "}
                {recommendations.length} ingredients
              </p>
            </>
          )}
        </section>
      )}

      {/* MEDICAL DISCLAIMER */}
      <p
        className="muted"
        style={{
          fontSize: ".9rem",
          marginTop: 28,
        }}
      >
        SkinSense is for educational purposes only and does not provide a
        medical diagnosis. Ingredient information is based on the available
        dataset. Always check ingredient suitability and consult a qualified
        professional when needed.
      </p>
    </main>
  );
}
