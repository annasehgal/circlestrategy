import React from "react"; // https://reactnative.dev/docs/intro-react
import "../Home.css";
import type { Page } from "../App";

// type Pages = "home" | "about" | "join" | "login" | "questionnaire" | "dash";
// https://stackoverflow.com/questions/43230765/typescript-react-access-component-property-types
type HomeProps = {
  setCurrentPage: (page: Page) => void;
  // user login check
  loggedIn: boolean;
};

const Home: React.FC<HomeProps> = ({ setCurrentPage , loggedIn}) => {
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
          onClick={() => setCurrentPage(loggedIn ? "dash" : "login")}
        >
          Go to Dashboard →
        </button>
      </section>
    </div>
  );
};

export default Home;
// thsi exports for rendeting to App.tsx