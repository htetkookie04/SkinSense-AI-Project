import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { toast } from "../lib/notify";

const STORAGE_KEY = "skinSenseQuestionnaire";

const questions = [
  {
    question: "How does your skin usually feel after washing your face?",
    options: [
      ["Tight or uncomfortable", "Dry"],
      ["Comfortable and balanced", "Normal"],
      ["Oily or greasy", "Oily"],
      ["Tight in some areas but oily in others", "Combination"],
    ],
  },
  {
    question: "How does your skin look during the middle of the day?",
    options: [
      ["Dry or flaky", "Dry"],
      ["Mostly balanced", "Normal"],
      ["Shiny across most of my face", "Oily"],
      [
        "Shiny around your forehead, nose or chin, but dry elsewhere",
        "Combination",
      ],
    ],
  },
  {
    question: "How visible are your pores?",
    options: [
      ["Small or barely visible", "Dry"],
      ["Moderately visible", "Normal"],
      ["Large or visible across most of my face", "Oily"],
      ["Visible mainly around my nose and forehead", "Combination"],
    ],
  },
  {
    question: "How often does your skin feel rough or flaky?",
    options: [
      ["Frequently", "Dry"],
      ["Rarely", "Normal"],
      ["Almost never; my skin is usually oily", "Oily"],
      ["Only in certain areas", "Combination"],
    ],
  },
  {
    question: "How does your skin react to new skincare products?",
    options: [
      ["Often becomes red, itchy or irritated", "Sensitive"],
      ["Usually tolerates new products well", "Not Sensitive"],
    ],
  },
  {
    question:
      "Does your skin frequently experience stinging, burning or redness?",
    options: [
      ["Yes, frequently", "Sensitive"],
      ["Sometimes", "Sensitive"],
      ["Rarely or never", "Not Sensitive"],
    ],
  },
];

export default function Questionnaire() {
  // Restore previously saved questionnaire data
  const [savedData] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [answers, setAnswers] = useState(() => {
    const savedAnswers = savedData?.answers || {};

    // Convert older saved answers (stored as values)
    // into the new format (stored as option labels).
    const convertedAnswers = {};

    Object.entries(savedAnswers).forEach(([index, answer]) => {
      const question = questions[Number(index)];

      if (!question) return;

      const matchingOption = question.options.find(
        ([label, value]) => label === answer || value === answer,
      );

      if (matchingOption) {
        convertedAnswers[index] = matchingOption[0];
      }
    });

    return convertedAnswers;
  });

  const [result, setResult] = useState(savedData?.result || null);

  // Automatically save answers and results
  useEffect(() => {
    const data = {
      answers,
      result,
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));

    // Keep compatibility with the existing Ingredient Checker
    if (result && !result.tie) {
      localStorage.setItem("skinSenseProfile", JSON.stringify(result));
    } else {
      localStorage.removeItem("skinSenseProfile");
    }
  }, [answers, result]);

  // Select one answer for each question
  const selectAnswer = (index, label) => {
    setAnswers((previous) => ({
      ...previous,
      [index]: label,
    }));

    setResult(null);
  };

  // Calculate skin profile
  const calculateResult = () => {
    const selectedAnswers = Object.entries(answers).map(([index, label]) => {
      const question = questions[Number(index)];

      const selectedOption = question?.options.find(
        ([optionLabel]) => optionLabel === label,
      );

      return [Number(index), selectedOption?.[1]];
    });

    const skinVotes = selectedAnswers
      .filter(([index]) => index < 4)
      .map(([, value]) => value);

    const sensitivityVotes = selectedAnswers
      .filter(([index]) => index >= 4)
      .map(([, value]) => value);

    if (skinVotes.length !== 4 || sensitivityVotes.length !== 2) {
      toast.warning("Please answer all six questions.");
      return;
    }

    const counts = {
      Dry: 0,
      Normal: 0,
      Oily: 0,
      Combination: 0,
    };

    skinVotes.forEach((vote) => counts[vote]++);

    const highest = Math.max(...Object.values(counts));

    const winners = Object.keys(counts).filter(
      (type) => counts[type] === highest,
    );

    const sensitiveCount = sensitivityVotes.filter(
      (vote) => vote === "Sensitive",
    ).length;

    const sensitivity = sensitiveCount >= 1 ? "Sensitive" : "Not Sensitive";

    if (winners.length > 1) {
      toast.info(
        "Your answers are tied. Please select your closest skin type.",
      );

      setResult({
        tie: true,
        options: winners,
        sensitivity,
      });

      return;
    }

    setResult({
      skinType: winners[0],
      sensitivity,
    });

    toast.success("Your skin profile has been saved!");
  };

  // Finish selecting a skin type when there is a tie
  const finishTie = (skinType) => {
    setResult({
      skinType,
      sensitivity: result.sensitivity,
    });

    toast.success("Your skin profile has been saved!");
  };

  // Reset questionnaire
  const resetQuestionnaire = () => {
    setAnswers({});
    setResult(null);

    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem("skinSenseProfile");

    toast.info("Questionnaire has been reset.");
  };

  const answeredCount = Object.keys(answers).length;

  const progress = (answeredCount / questions.length) * 100;

  return (
    <main className="questionnaire-page">
      {/* PAGE HEADER */}
      <header className="questionnaire-header questionnaire-reveal">
        <span className="questionnaire-eyebrow">
          <span />
          YOUR PERSONAL SKINCARE GUIDE
        </span>

        <h1>
          Discover Your Skin,
          <span> Naturally.</span>
        </h1>

        <p>
          Get to know your skin better. Answer six simple questions to discover
          your estimated skin type and sensitivity.
        </p>
      </header>

      {!result && (
        <section className="questionnaire-content questionnaire-reveal">
          {/* PROGRESS */}
          <div className="questionnaire-progress-section">
            <div className="questionnaire-progress-label">
              <strong>Your Progress</strong>
              <span>
                {answeredCount} of {questions.length} answered
              </span>
            </div>

            <div
              className="questionnaire-progress-track"
              role="progressbar"
              aria-valuenow={answeredCount}
              aria-valuemin={0}
              aria-valuemax={questions.length}
              aria-label="Questionnaire progress"
            >
              <div
                className="questionnaire-progress-fill"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* QUESTIONS */}
          <div className="questionnaire-list">
            {questions.map((item, index) => (
              <section
                key={index}
                className="questionnaire-question questionnaire-reveal"
                style={{
                  "--question-index": index,
                }}
              >
                <div className="questionnaire-question-heading">
                  <span className="questionnaire-number">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <div>
                    <span className="questionnaire-step">
                      QUESTION {index + 1} OF {questions.length}
                    </span>

                    <h2>{item.question}</h2>
                  </div>
                </div>

                <div className="questionnaire-options">
                  {item.options.map(([label, value]) => {
                    // Compare labels instead of values
                    // to prevent multiple selections with the same value.
                    const selected = answers[index] === label;

                    return (
                      <label
                        key={label}
                        className={`questionnaire-option ${
                          selected ? "selected" : ""
                        }`}
                      >
                        <input
                          type="radio"
                          name={`question-${index}`}
                          value={label}
                          checked={selected}
                          onChange={() => selectAnswer(index, label)}
                        />

                        <span className="questionnaire-radio" />

                        <span className="questionnaire-option-text">
                          {label}
                        </span>

                        {selected && (
                          <span className="questionnaire-option-check">✓</span>
                        )}
                      </label>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>

          {/* ACTIONS */}
          <div className="questionnaire-actions">
            <button
              className="questionnaire-submit"
              type="button"
              onClick={calculateResult}
            >
              Discover My Skin Profile
              <span>→</span>
            </button>

            {answeredCount > 0 && (
              <button
                className="questionnaire-reset"
                type="button"
                onClick={resetQuestionnaire}
              >
                Clear Answers
              </button>
            )}
          </div>

          <p className="questionnaire-note">
            Your answers are saved in this browser so you can continue later.
          </p>
        </section>
      )}

      {/* RESULTS */}
      {result && (
        <section className="questionnaire-result questionnaire-reveal">
          <div className="questionnaire-result-heading">
            <span className="questionnaire-result-icon">✿</span>

            <span className="questionnaire-eyebrow">
              YOUR PERSONAL SKIN PROFILE
            </span>

            <h2>Your Skin Profile</h2>

            <p>Here is what your answers suggest about your skin.</p>
          </div>

          {result.tie ? (
            <div className="questionnaire-tie-section">
              <h3>Let's find your closest skin type.</h3>

              <p>
                Your answers are equally matched between these skin types.
                Choose the one that best describes your skin.
              </p>

              <div className="questionnaire-tie-options">
                {result.options.map((type) => (
                  <button
                    key={type}
                    type="button"
                    className="questionnaire-tie-button"
                    onClick={() => finishTie(type)}
                  >
                    {type}
                    <span>→</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              <div className="questionnaire-profile-grid">
                <div className="questionnaire-profile-card">
                  <span className="questionnaire-profile-icon">✧</span>
                  <span>YOUR SKIN TYPE</span>
                  <h3>{result.skinType}</h3>
                </div>

                <div className="questionnaire-profile-card">
                  <span className="questionnaire-profile-icon">❀</span>
                  <span>SKIN SENSITIVITY</span>
                  <h3>{result.sensitivity}</h3>
                </div>
              </div>

              {result.sensitivity === "Sensitive" && (
                <p className="questionnaire-sensitive-note">
                  Your answers suggest that your skin may be sensitive.
                  Introduce new skincare products carefully and perform a patch
                  test before use.
                </p>
              )}

              <p className="questionnaire-result-disclaimer">
                This questionnaire provides an educational estimate. It is not a
                medical assessment.
              </p>

              <Link
                className="questionnaire-ingredient-link"
                to="/ingredient-checker"
              >
                Check Skincare Ingredients
                <span>→</span>
              </Link>
            </>
          )}

          <button
            className="questionnaire-retake"
            type="button"
            onClick={resetQuestionnaire}
          >
            Retake Questionnaire
          </button>
        </section>
      )}
    </main>
  );
}
