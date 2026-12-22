import { useEffect, useState } from "react";
import { scrollToTop as smoothScrollToTop } from "../lib/smoothScroll";

export default function BackToTop() {
  const [showButton, setShowButton] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const scrollableHeight =
        document.documentElement.scrollHeight - window.innerHeight;

      setShowButton(scrollableHeight > 300 && window.scrollY > 300);
    };

    window.addEventListener("scroll", handleScroll);
    handleScroll();

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const scrollToTop = () => {
    smoothScrollToTop();
  };

  if (!showButton) return null;

  return (
    <button
      className="back-to-top"
      onClick={scrollToTop}
      type="button"
      aria-label="Back to top"
      title="Back to top"
    >
      ↑
    </button>
  );
}
