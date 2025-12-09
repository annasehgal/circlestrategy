import React from "react";
import "../Home.css";

type Pages = "home" | "about" | "join" | "login" | "questionnaire" | "dash";

type HomeProps = {
  setCurrentPage: (page: Pages) => void;
};

const Home: React.FC<HomeProps> = ({ setCurrentPage }) => {
  return (
    <div className="home-container">
      <section className="home-hero">
        <h1 className="home-title">Learn. Share. Apply.</h1>

        <p className="home-subtitle">
          Join communities, share strategies, and turn real-world advice into
          personalized actions. CircleStrategy helps you grow, learn, and
          connect with others.
        </p>

        <button
          className="home-cta-btn"
          onClick={() => setCurrentPage("dash")}
        >
          Go to Dashboard →
        </button>
      </section>
    </div>
  );
};

export default Home;
