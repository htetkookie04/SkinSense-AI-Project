import { useEffect, useState } from "react";
import API from "../services/api";

export default function History() {
  const [analyses, setAnalyses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchAnalyses = async () => {
      try {
        const response = await API.get("/analysis");

        setAnalyses(response.data.data);
      } catch (err) {
        setError("Could not load analysis history.");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalyses();
  }, []);

  if (loading) return <p>Loading analysis history...</p>;

  if (error) return <p>{error}</p>;

  return (
    <main className="container" style={{ paddingTop: 56 }}>
      <h1>Analysis History</h1>

      {analyses.length === 0 ? (
        <p>No analysis records found.</p>
      ) : (
        analyses.map((analysis) => (
          <section className="panel" key={analysis._id}>
            <h3>{analysis.predictedClass}</h3>
            <p>Confidence: {(analysis.confidence * 100).toFixed(1)}%</p>
            <p>Date: {new Date(analysis.createdAt).toLocaleString()}</p>
          </section>
        ))
      )}
    </main>
  );
}
