/** Champ d'étoiles CSS + nébuleuses lentes + filantes — ambiance shell. */
export function AmbientStars() {
  return (
    <div className="ambient-stars pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden>
      <span className="ambient-star" style={{ top: "6%", left: "8%", animationDelay: "0s", animationDuration: "3.8s" }} />
      <span className="ambient-star ambient-star--lg" style={{ top: "11%", left: "42%", animationDelay: "0.6s", animationDuration: "5.2s" }} />
      <span className="ambient-star" style={{ top: "9%", left: "78%", animationDelay: "1.2s", animationDuration: "4.1s" }} />
      <span className="ambient-star" style={{ top: "18%", left: "22%", animationDelay: "2.1s", animationDuration: "4.8s" }} />
      <span className="ambient-star ambient-star--warm" style={{ top: "22%", left: "61%", animationDelay: "0.4s", animationDuration: "5.5s" }} />
      <span className="ambient-star" style={{ top: "28%", left: "88%", animationDelay: "1.8s", animationDuration: "3.6s" }} />
      <span className="ambient-star ambient-star--lg" style={{ top: "34%", left: "14%", animationDelay: "0.9s", animationDuration: "6s" }} />
      <span className="ambient-star" style={{ top: "38%", left: "48%", animationDelay: "2.4s", animationDuration: "4.2s" }} />
      <span className="ambient-star ambient-star--warm" style={{ top: "44%", left: "72%", animationDelay: "1.1s", animationDuration: "5s" }} />
      <span className="ambient-star" style={{ top: "52%", left: "5%", animationDelay: "3s", animationDuration: "4.4s" }} />
      <span className="ambient-star ambient-star--lg" style={{ top: "56%", left: "36%", animationDelay: "0.2s", animationDuration: "5.8s" }} />
      <span className="ambient-star" style={{ top: "58%", left: "92%", animationDelay: "1.5s", animationDuration: "3.9s" }} />
      <span className="ambient-star" style={{ top: "66%", left: "18%", animationDelay: "2.8s", animationDuration: "4.6s" }} />
      <span className="ambient-star ambient-star--warm" style={{ top: "70%", left: "55%", animationDelay: "0.7s", animationDuration: "5.1s" }} />
      <span className="ambient-star" style={{ top: "74%", left: "81%", animationDelay: "1.9s", animationDuration: "4s" }} />
      <span className="ambient-star ambient-star--lg" style={{ top: "82%", left: "28%", animationDelay: "2.2s", animationDuration: "5.4s" }} />
      <span className="ambient-star" style={{ top: "86%", left: "64%", animationDelay: "0.3s", animationDuration: "4.7s" }} />
      <span className="ambient-star" style={{ top: "90%", left: "12%", animationDelay: "1.4s", animationDuration: "3.7s" }} />

      <span className="shooting-star" style={{ top: "10%", left: "15%", animationDelay: "3s", animationDuration: "7s" }} />
      <span className="shooting-star shooting-star--slow" style={{ top: "24%", left: "62%", animationDelay: "8s", animationDuration: "9s" }} />
      <span className="shooting-star" style={{ top: "42%", left: "35%", animationDelay: "14s", animationDuration: "7.5s" }} />
      <span className="shooting-star shooting-star--warm" style={{ top: "58%", left: "78%", animationDelay: "20s", animationDuration: "8s" }} />

      <div className="film-grain" />
    </div>
  );
}
