import { useState } from "react";
import Navigation  from "./components/Navigation"
import Home from "./pages/Home"
import About from "./pages/About"
import Join from "./pages/accounts/Join"
import Login from "./pages/accounts/Login"
import Questionnaire from "./pages/Questionnaire";
import Dash from "./pages/Dash";


type Pages = "home" | "about" | "join" | "login" | "questionnaire" | "dash";

const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<Pages>("home");
  const renderPage = () => {
    switch (currentPage) {
      case "home":
        return <Home setCurrentPage={setCurrentPage} />;
      case "about":
        return <About />;
      case "join":
        return <Join />;
      case "login":
        return <Login />;
      case "questionnaire":
        return <Questionnaire />;
      case "dash":
        return <Dash />;
      default:
        return <Home setCurrentPage={setCurrentPage} />;
    }
  };
  return (
    <div>
      <Navigation currentPage={currentPage} setCurrentPage={setCurrentPage} />
      <h1></h1>
      <div className="container mt-4">
        {renderPage()}
      </div>
    </div>
  )
}

export default App