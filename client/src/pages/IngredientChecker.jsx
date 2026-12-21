import { useState, useEffect, useRef } from "react";
import API from "../services/api";

function IngredientChecker() {
  // Load skin type from questionnaire
  const [skinType, setSkinType] = useState(() => {
    try {
      const profile = JSON.parse(sessionStorage.getItem("skinSenseProfile"));

      const normalizedType = profile?.skinType?.toLowerCase();

      const validTypes = ["dry", "normal", "oily", "combination"];

      return validTypes.includes(normalizedType) ? normalizedType : "oily";
    } catch {
      return "oily";
    }
  });

  // Load sensitivity from questionnaire
  const [isSensitive, setIsSensitive] = useState(() => {
    try {
      const profile = JSON.parse(sessionStorage.getItem("skinSenseProfile"));

      return profile?.sensitivity?.toLowerCase() === "sensitive";
    } catch {
      return false;
    }
  });

  const [ingredients, setIngredients] = useState("");
  const [results, setResults] = useState([]);
  const [disclaimer, setDisclaimer] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Custom dropdown states
  const [skinDropdownOpen, setSkinDropdownOpen] = useState(false);
  const [sensitiveDropdownOpen, setSensitiveDropdownOpen] = useState(false);

  const skinDropdownRef = useRef(null);
  const sensitiveDropdownRef = useRef(null);

  // Dropdown options
  const skinTypes = [
    { value: "dry", label: "Dry Skin" },
    { value: "normal", label: "Normal Skin" },
    { value: "oily", label: "Oily Skin" },
    { value: "combination", label: "Combination Skin" },
  ];

  const skinTypeLabel = skinTypes.find(
    (item) => item.value === skinType,
  )?.label;

  // Close dropdowns when clicking outside or pressing Escape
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

  // Check ingredients
  const handleCheck = async (e) => {
    e.preventDefault();

    if (!ingredients.trim()) {
      setError("Please enter your ingredient list.");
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
    <div className="ingredient-checker-page">
      <div className="ingredient-checker-card">
        <h1>Ingredient Checker</h1>

        <p>
          Check skincare ingredients based on your skin profile and discover
          which ingredients may be suitable for you.
        </p>

        <form onSubmit={handleCheck}>
          {/* SKIN TYPE */}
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
              <div
                className="custom-filter-menu"
                role="listbox"
                aria-label="Skin type"
              >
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

          {/* SENSITIVE SKIN */}
          <label>Is your skin sensitive?</label>

          <div className="custom-filter-dropdown" ref={sensitiveDropdownRef}>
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
              <div
                className="custom-filter-menu"
                role="listbox"
                aria-label="Sensitive skin"
              >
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

          {/* INGREDIENT LIST */}
          <label htmlFor="ingredient-list">Ingredient List</label>

          <textarea
            id="ingredient-list"
            value={ingredients}
            onChange={(e) => setIngredients(e.target.value)}
            placeholder="Example: Water, Glycerin, Niacinamide, Salicylic Acid..."
            rows={7}
            disabled={loading}
          />

          <p className="ingredient-input-hint">
            Separate ingredients with commas for better results.
          </p>

          {/* CHECK BUTTON */}
          <button
            type="submit"
            className="check-ingredient-btn"
            disabled={loading}
          >
            {loading ? "Checking Ingredients..." : "Check Ingredients"}
          </button>
        </form>

        {/* ERROR MESSAGE */}
        {error && <p className="error-message">{error}</p>}

        {/* RESULTS */}
        {results.length > 0 && (
          <section className="ingredient-results">
            <h2>Analysis Results</h2>

            <div className="ingredient-results-list">
              {results.map((item, index) => (
                <article
                  className="ingredient-result-card"
                  key={`${item.name}-${index}`}
                >
                  <div className="ingredient-result-heading">
                    <h3>{item.name}</h3>

                    <span
                      className={`ingredient-status ${item.status
                        ?.toLowerCase()
                        .replace(/\s+/g, "-")}`}
                    >
                      {item.status}
                    </span>
                  </div>

                  <p>{item.message}</p>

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
          </section>
        )}

        {/* DISCLAIMER */}
        {disclaimer && <p className="ingredient-disclaimer">{disclaimer}</p>}
      </div>
    </div>
  );
}

export default IngredientChecker;
