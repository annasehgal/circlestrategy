import { useState } from "react";
import "../Questionnaire.css";
import api from "../api/axios";
// html page turned into react typescript component
// reference: lauren's html version of questionnaire in previous versions
// https://stackoverflow.com/questions/43230765/typescript-react-access-component-property-types
type Props = { onComplete: () => void };

type FormData = {
  role: string;
  experience: string;
  goals: string[];
  interests: string[];
  travel: string;
  spaces: string[];
};

const Questionnaire: React.FC<Props> = ({ onComplete }) => {
  const [step, setStep] = useState(1);
  const [data, setData] = useState<FormData>({
    role: "",
    experience: "",
    goals: [],
    interests: [],
    travel: "",
    spaces: [],
  });

  const toggleMulti = (field: keyof FormData, value: string) => {
    setData(prev => {
      const current = prev[field] as string[];
      const exists = current.includes(value);
      return {
        ...prev,
        [field]: exists
          ? current.filter(v => v !== value)
          : [...current, value],
      };
    });
  };

  const next = () => {
    if (step < 6) setStep(step + 1);
  };

  const back = () => {
    if (step > 1) setStep(step - 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post("/profile/questionnaire/", data);
      console.log("Questionnaire submitted:", data);
      alert("Thanks! Your preferences have been saved.");
      // later: send to backend
      onComplete();
    } catch (err) {
      console.error(err);
      alert("Could not save your preferences. Please try again.");
    }
  };

  const canNext = () => {
    if (step === 1) return data.role !== "";
    if (step === 2) return data.experience !== "";
    if (step === 5) return data.travel !== "";
    return true; // others optional for now
  };

  return (
    <div className="container">
      <h1>User Questionnaire</h1>
      <p className="question-intro">
        Please answer a few quick questions to help us match you with the best community group.
      </p>

      <form onSubmit={handleSubmit} className="questionnaire-form">
        {/* progress */}
        <div className="question-step">
          Question {step} of 6
        </div>

        {step === 1 && (
          <div className="question">
            <label className="question-label">
              1. What best describes you?
            </label>
            <label><input
              type="radio"
              name="role"
              value="Student"
              checked={data.role === "Student"}
              onChange={e => setData({ ...data, role: e.target.value })}
            />Student</label>
            <label><input
              type="radio"
              name="role"
              value="Professional"
              checked={data.role === "Professional"}
              onChange={e => setData({ ...data, role: e.target.value })}
            />Professional</label>
            <label><input
              type="radio"
              name="role"
              value="Entrepreneur"
              checked={data.role === "Entrepreneur"}
              onChange={e => setData({ ...data, role: e.target.value })}
            />Entrepreneur</label>
            <label><input
              type="radio"
              name="role"
              value="Hobbyist"
              checked={data.role === "Hobbyist"}
              onChange={e => setData({ ...data, role: e.target.value })}
            />Hobbyist</label>
            <label><input
              type="radio"
              name="role"
              value="Other"
              checked={data.role === "Other"}
              onChange={e => setData({ ...data, role: e.target.value })}
            />Other</label>
          </div>
        )}

        {step === 2 && (
          <div className="question">
            <label className="question-label">
              2. What’s your current experience level with your main area of interest?
            </label>
            {["Beginner", "Intermediate", "Advanced", "Expert"].map(level => (
              <label key={level}>
                <input
                  type="radio"
                  name="experience"
                  value={level}
                  checked={data.experience === level}
                  onChange={e => setData({ ...data, experience: e.target.value })}
                />
                {level}
              </label>
            ))}
          </div>
        )}

        {step === 3 && (
          <div className="question">
            <label className="question-label">
              3. What are you hoping to get out of CircleStrategy?
            </label>
            {[
              "Learn from others",
              "Share my expertise",
              "Network",
              "Attend local events",
              "Collaborate on projects",
            ].map(goal => (
              <label key={goal}>
                <input
                  type="checkbox"
                  checked={data.goals.includes(goal)}
                  onChange={() => toggleMulti("goals", goal)}
                />
                {goal}
              </label>
            ))}
          </div>
        )}

        {step === 4 && (
          <div className="question">
            <label className="question-label">
              4. Which topics interest you the most?
            </label>
            {[
              "Investing",
              "Business strategy",
              "Marketing",
              "Technology",
              "Personal development",
              "Education",
              "Wellness",
              "Local entrepreneurship",
              "Creative industries",
              "Other",
            ].map(topic => (
              <label key={topic}>
                <input
                  type="checkbox"
                  checked={data.interests.includes(topic)}
                  onChange={() => toggleMulti("interests", topic)}
                />
                {topic}
              </label>
            ))}
          </div>
        )}

        {step === 5 && (
          <div className="question">
            <label className="question-label">
              5. How far are you willing to travel for local workshops?
            </label>
            {["Within 5 miles", "10 miles", "25+ miles"].map(option => (
              <label key={option}>
                <input
                  type="radio"
                  name="travel"
                  value={option}
                  checked={data.travel === option}
                  onChange={e => setData({ ...data, travel: e.target.value })}
                />
                {option}
              </label>
            ))}
          </div>
        )}

        {step === 6 && (
          <div className="question">
            <label className="question-label">
              6. Which types of local spaces interest you most?
            </label>
            {["Coffee shops", "Libraries", "Community centers"].map(space => (
              <label key={space}>
                <input
                  type="checkbox"
                  checked={data.spaces.includes(space)}
                  onChange={() => toggleMulti("spaces", space)}
                />
                {space}
              </label>
            ))}
          </div>
        )}

        {/* nav buttons */}
        <div className="question-actions">
          {step > 1 && (
            <button
              type="button"
              className="btn-secondary"
              onClick={back}
            >
              Back
            </button>
          )}

          {step < 6 && (
            <button
              type="button"
              className="btn-primary"
              onClick={next}
              disabled={!canNext()}
            >
              Next
            </button>
          )}

          {step === 6 && (
            <button
              type="submit"
              className="btn-primary"
            >
              Submit
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

export default Questionnaire;