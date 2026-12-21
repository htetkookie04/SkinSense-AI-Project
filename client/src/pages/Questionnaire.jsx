import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";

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
        "Shiny around my forehead, nose or chin, but dry elsewhere",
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
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);

  const selectAnswer = (index, value) => {
    setAnswers((previous) => ({
      ...previous,
      [index]: value,
    }));
    setResult(null);
  };

  const calculateResult = () => {
    const skinVotes = Object.entries(answers)
      .filter(([index]) => Number(index) < 4)
      .map(([, value]) => value);

    const sensitivityVotes = Object.entries(answers)
      .filter(([index]) => Number(index) >= 4)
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

    let skinType = winners[0];

    if (winners.length > 1) {
      toast.info(
        "Your answers are tied. Please select your closest skin type.",
      );
      setResult({
        tie: true,
        options: winners,
        sensitivity: sensitivityVotes.includes("Sensitive")
          ? "Sensitive"
          : "Not Sensitive",
      });
      return;
    }

    const sensitiveCount = sensitivityVotes.filter(
      (vote) => vote === "Sensitive",
    ).length;

    const sensitivity = sensitiveCount >= 1 ? "Sensitive" : "Not Sensitive";

    const finalResult = {
      skinType,
      sensitivity,
    };

    setResult(finalResult);
    sessionStorage.setItem("skinSenseProfile", JSON.stringify(finalResult));
  };

  const finishTie = (skinType) => {
    const finalResult = {
      skinType,
      sensitivity: result.sensitivity,
    };

    setResult(finalResult);
    sessionStorage.setItem("skinSenseProfile", JSON.stringify(finalResult));
  };

  const resetQuestionnaire = () => {
    setAnswers({});
    setResult(null);
    sessionStorage.removeItem("skinSenseProfile");
  };

  return (
    <main className="container" style={{ maxWidth: 850, paddingTop: 50 }}>
      <h1>Discover Your Skin Type</h1>

      <p className="muted">
        Answer these six questions to receive an educational estimate of your
        skin type and sensitivity.
      </p>

      {!result && (
        <>
          <div className="panel">
            <p>
              <strong>{Object.keys(answers).length} of 6 answered</strong>
            </p>

            {questions.map((item, index) => (
              <section key={index} style={{ marginBottom: 28 }}>
                <h3>
                  {index + 1}. {item.question}
                </h3>

                {item.options.map(([label, value]) => (
                  <label
                    key={label}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      padding: 12,
                      marginBottom: 8,
                      border: "1px solid #ddd",
                      borderRadius: 8,
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="radio"
                      name={`question-${index}`}
                      checked={answers[index] === value}
                      onChange={() => selectAnswer(index, value)}
                    />
                    {label}
                  </label>
                ))}
              </section>
            ))}

            <button className="button" type="button" onClick={calculateResult}>
              Calculate My Skin Profile
            </button>
          </div>
        </>
      )}

      {result && (
        <section className="panel" style={{ marginTop: 25 }}>
          <h2>Your Skin Profile</h2>

          {result.tie ? (
            <>
              <p>Your skin type answers are tied. Choose the closest match:</p>

              {result.options.map((type) => (
                <button
                  key={type}
                  className="button"
                  style={{ margin: 5 }}
                  onClick={() => finishTie(type)}
                >
                  {type}
                </button>
              ))}
            </>
          ) : (
            <>
              <h3>Skin Type: {result.skinType}</h3>
              <h3>Skin Sensitivity: {result.sensitivity}</h3>

              {result.sensitivity === "Sensitive" && (
                <p style={{ color: "#b45309" }}>
                  Your skin may be sensitive. Introduce new skincare products
                  carefully and perform a patch test before use.
                </p>
              )}

              <p className="muted">
                This questionnaire provides an educational estimate. It is not a
                medical assessment.
              </p>

              <Link className="button" to="/ingredient-checker">
                Check Ingredients
              </Link>
            </>
          )}

          <div style={{ marginTop: 20 }}>
            <button
              className="button"
              type="button"
              onClick={resetQuestionnaire}
            >
              Retake Questionnaire
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
