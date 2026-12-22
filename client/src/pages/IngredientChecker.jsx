import { useState, useEffect, useRef } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark } from "@fortawesome/free-solid-svg-icons";
import API from "../services/api";
import "./IngredientChecker.css";

const STORAGE_KEY = "skinSenseIngredientChecker";

// Ingredients that need care come first, then suitable, then unknown
const STATUS_ORDER = ["Caution", "Suitable", "Unknown"];
const STATUS_ICONS = { Suitable: "✓", Caution: "!", Unknown: "?" };
const statusClass = (status) =>
  STATUS_ORDER.includes(status) ? status.toLowerCase() : "unknown";

function IngredientChecker() {
  const [profile] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("skinSenseProfile"));
    } catch {
      return null;
    }
  });

  const [savedData] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    } catch {
      return {};
    }
  });

  const validTypes = ["dry", "normal", "oily", "combination"];
  const normalizedType = profile?.skinType?.toLowerCase();

  const [skinType, setSkinType] = useState(
    validTypes.includes(normalizedType)
      ? normalizedType
      : validTypes.includes(savedData.skinType)
        ? savedData.skinType
        : "oily",
  );

  const [isSensitive, setIsSensitive] = useState(
    profile
      ? profile.sensitivity?.toLowerCase() === "sensitive"
      : (savedData.isSensitive ?? false),
  );

  const [ingredients, setIngredients] = useState(savedData.ingredients || "");
  const [results, setResults] = useState(savedData.results || []);
  const [disclaimer, setDisclaimer] = useState(savedData.disclaimer || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [skinDropdownOpen, setSkinDropdownOpen] = useState(false);
  const [sensitiveDropdownOpen, setSensitiveDropdownOpen] = useState(false);

  const skinDropdownRef = useRef(null);
  const sensitiveDropdownRef = useRef(null);

  const skinTypes = [
    { value: "dry", label: "Dry Skin" },
    { value: "normal", label: "Normal Skin" },
    { value: "oily", label: "Oily Skin" },
    { value: "combination", label: "Combination Skin" },
  ];

  const skinTypeLabel = skinTypes.find(
    (item) => item.value === skinType,
  )?.label;

  // Group the results by status (stable, so list order is kept within a group)
  const rank = (status) => {
    const position = STATUS_ORDER.indexOf(status);
    return position === -1 ? STATUS_ORDER.length : position;
  };
  const sortedResults = [...results].sort(
    (a, b) => rank(a.status) - rank(b.status),
  );
  const counts = results.reduce((total, item) => {
    total[item.status] = (total[item.status] || 0) + 1;
    return total;
  }, {});
  const cautionNames = results
    .filter((item) => item.status === "Caution")
    .map((item) => item.name);

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        skinType,
        isSensitive,
        ingredients,
        results,
        disclaimer,
      }),
    );
  }, [skinType, isSensitive, ingredients, results, disclaimer]);

  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        skinDropdownRef.current &&
        !skinDropdownRef.current.contains(event.target)
      ) {
        setSkinDropdownOpen(false);
      }

      if (
        sensitiveDropdownRef.current &&
        !sensitiveDropdownRef.current.contains(event.target)
      ) {
        setSensitiveDropdownOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setSkinDropdownOpen(false);
        setSensitiveDropdownOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleClearIngredients = () => {
    setIngredients("");
    setResults([]);
    setDisclaimer("");
    setError("");
  };

  const handleCheck = async (e) => {
    e.preventDefault();

    if (!ingredients.trim()) {
      setError("Please enter your ingredient list.");
      setResults([]);
      setDisclaimer("");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setResults([]);
      setDisclaimer("");

      const response = await API.post("/ingredients/check", {
        skinType,
        isSensitive,
        ingredients,
      });

      setResults(response.data.data.results);
      setDisclaimer(response.data.data.disclaimer);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to check ingredients. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="ingredient-checker-page">
      {/* PAGE HEADER */}
      <header className="ingredient-checker-header">
        <span className="ingredient-checker-eyebrow">
          <span />
          YOUR PERSONAL SKINCARE GUIDE
        </span>

        <h1>
          Understand Your Ingredients,
          <span> Choose Better.</span>
        </h1>

        <p>
          Discover how skincare ingredients may work with your skin type and
          sensitivity. Enter an ingredient list to get a personalized
          suitability review.
        </p>
      </header>

      {/* CHECKER CONTENT */}
      <section className="ingredient-checker-content">
        <div className="ingredient-checker-intro">
          <span className="ingredient-checker-step">
            01 / YOUR SKIN PROFILE
          </span>
          <h2>Tell us about your skin</h2>
          <p>
            Your skin profile helps us provide more relevant ingredient
            information.
          </p>
        </div>

        <form className="ingredient-checker-form" onSubmit={handleCheck}>
          {/* SKIN PROFILE FIELDS */}
          <div className="ingredient-profile-fields">
            <div className="ingredient-field">
              <label>Skin Type</label>

              <div className="custom-filter-dropdown" ref={skinDropdownRef}>
                <button
                  type="button"
                  className={`custom-filter-trigger ${
                    skinDropdownOpen ? "active" : ""
                  }`}
                  onClick={() => {
                    setSkinDropdownOpen((previous) => !previous);
                    setSensitiveDropdownOpen(false);
                  }}
                  disabled={loading}
                  aria-expanded={skinDropdownOpen}
                  aria-haspopup="listbox"
                >
                  <span>{skinTypeLabel}</span>
                  <span
                    className={`custom-filter-chevron ${
                      skinDropdownOpen ? "rotated" : ""
                    }`}
                  >
                    ▾
                  </span>
                </button>

                {skinDropdownOpen && (
                  <div className="custom-filter-menu" role="listbox">
                    {skinTypes.map((item) => (
                      <button
                        key={item.value}
                        type="button"
                        role="option"
                        aria-selected={skinType === item.value}
                        className={`custom-filter-option ${
                          skinType === item.value ? "selected" : ""
                        }`}
                        onClick={() => {
                          setSkinType(item.value);
                          setSkinDropdownOpen(false);
                          setResults([]);
                          setDisclaimer("");
                        }}
                      >
                        <span>{item.label}</span>
                        {skinType === item.value && (
                          <span className="custom-filter-check">✓</span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="ingredient-field">
              <label>Is your skin sensitive?</label>

              <div
                className="custom-filter-dropdown"
                ref={sensitiveDropdownRef}
              >
                <button
                  type="button"
                  className={`custom-filter-trigger ${
                    sensitiveDropdownOpen ? "active" : ""
                  }`}
                  onClick={() => {
                    setSensitiveDropdownOpen((previous) => !previous);
                    setSkinDropdownOpen(false);
                  }}
                  disabled={loading}
                  aria-expanded={sensitiveDropdownOpen}
                  aria-haspopup="listbox"
                >
                  <span>{isSensitive ? "Yes" : "No"}</span>
                  <span
                    className={`custom-filter-chevron ${
                      sensitiveDropdownOpen ? "rotated" : ""
                    }`}
                  >
                    ▾
                  </span>
                </button>

                {sensitiveDropdownOpen && (
                  <div className="custom-filter-menu" role="listbox">
                    {[
                      { value: false, label: "No" },
                      { value: true, label: "Yes" },
                    ].map((item) => (
                      <button
                        key={String(item.value)}
                        type="button"
                        role="option"
                        aria-selected={isSensitive === item.value}
                        className={`custom-filter-option ${
                          isSensitive === item.value ? "selected" : ""
                        }`}
                        onClick={() => {
                          setIsSensitive(item.value);
                          setSensitiveDropdownOpen(false);
                          setResults([]);
                          setDisclaimer("");
                        }}
                      >
                        <span>{item.label}</span>
                        {isSensitive === item.value && (
                          <span className="custom-filter-check">✓</span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* INGREDIENT INPUT */}
          <div className="ingredient-input-section">
            <span className="ingredient-checker-step">
              02 / INGREDIENT LIST
            </span>

            <label htmlFor="ingredient-list">
              Enter your skincare ingredients
              <span className="required-star">*</span>
            </label>

            <div className="ingredient-textarea-wrapper">
              <textarea
                id="ingredient-list"
                value={ingredients}
                onChange={(e) => {
                  setIngredients(e.target.value);
                  setResults([]);
                  setDisclaimer("");
                  setError("");
                }}
                placeholder="Example: Water, Glycerin, Niacinamide, Salicylic Acid..."
                rows={8}
                disabled={loading}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? "ingredient-error" : undefined}
              />

              {ingredients.trim() && !loading && (
                <button
                  type="button"
                  className="ingredient-clear-icon"
                  onClick={handleClearIngredients}
                  aria-label="Clear ingredient list"
                  title="Clear ingredient list"
                >
                  <FontAwesomeIcon icon={faXmark} />
                </button>
              )}
            </div>

            <p className="ingredient-input-hint">
              Separate ingredients with commas for more accurate results.
            </p>

            {error && (
              <p id="ingredient-error" className="error-message" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="check-ingredient-btn"
              disabled={loading}
            >
              {loading ? "Checking Ingredients..." : "Check My Ingredients"}
              <span>→</span>
            </button>
          </div>
        </form>

        {/* RESULTS */}
        {results.length > 0 && (
          <section className="ingredient-results">
            <div className="ingredient-results-heading">
              <span className="ingredient-checker-step">03 / YOUR RESULTS</span>
              <h2>Your Ingredient Review</h2>
              <p>Here is how the ingredients may suit your skin profile.</p>
            </div>

            {/* Summary: counts per status, and which ingredients need care */}
            <div className="ingredient-summary">
              {STATUS_ORDER.map((status) => (
                <span
                  key={status}
                  className={`ingredient-summary-chip ${statusClass(status)}`}
                >
                  <i aria-hidden="true">{STATUS_ICONS[status]}</i>
                  {counts[status] || 0} {status}
                </span>
              ))}
            </div>

            {cautionNames.length > 0 && (
              <p className="ingredient-caution-callout" role="note">
                <i aria-hidden="true">!</i>
                <span>
                  <b>Use with care:</b> {cautionNames.join(", ")}
                </span>
              </p>
            )}

            <div className="ingredient-results-list">
              {sortedResults.map((item, index) => (
                <article
                  className={`ingredient-result-card ${statusClass(item.status)}`}
                  key={`${item.name}-${index}`}
                >
                  <div className="ingredient-result-heading">
                    <h3>{item.name}</h3>

                    <span
                      className={`ingredient-status ${statusClass(item.status)}`}
                    >
                      <i aria-hidden="true">{STATUS_ICONS[item.status]}</i>
                      {item.status}
                    </span>
                  </div>

                  <p className="ingredient-verdict">{item.message}</p>

                  {item.description && <p>{item.description}</p>}

                  {item.benefits && (
                    <>
                      <strong>Benefits</strong>
                      <p>{item.benefits}</p>
                    </>
                  )}

                  {item.whoShouldAvoid?.length > 0 && (
                    <>
                      <strong>Cautions</strong>
                      <p>{item.whoShouldAvoid.join(", ")}</p>
                    </>
                  )}

                  {item.sourceUrl && (
                    <a href={item.sourceUrl} target="_blank" rel="noreferrer">
                      View Source →
                    </a>
                  )}
                </article>
              ))}
            </div>

            {disclaimer && (
              <p className="ingredient-disclaimer">{disclaimer}</p>
            )}
          </section>
        )}
      </section>
    </main>
  );
}

export default IngredientChecker;
