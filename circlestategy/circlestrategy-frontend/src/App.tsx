import React, { useEffect, useState } from "react";
import Navigation from "./components/Navigation";
import Home from "./pages/Home";
import About from "./pages/About";
import Register from "./pages/accounts/Register";
import Login from "./pages/accounts/Login";
import Questionnaire from "./pages/Questionnaire";
import Dash from "./pages/Dash";
import api from "./api/axios";
import Profile from "./pages/Profiles";
import CheckInMap from "./pages/Checkin";
//  type of pages we have
export type Page =
  | "home"
  | "about"
  | "join"
  | "login"
  | "questionnaire"
  | "dash"
  | "admin"
  | "profile"
  | "checkin";

const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<Page>("home");
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(
    () => !!localStorage.getItem("access")
  );
  const [isAdmin, setIsAdmin] = useState<boolean>(false);

  useEffect(() => {
    const token = localStorage.getItem("access");
    if (!token) return;

    api
      .get("/auth/user/") // navigaition to profile
      .then((res) => {
        setIsLoggedIn(true);
        setIsAdmin(!!res.data.is_staff);
        const completed = !!res.data.has_completed_questionnaire;
        setCurrentPage(completed ? "dash" : "questionnaire");
      })
      .catch(() => {
        localStorage.removeItem("access");
        localStorage.removeItem("refresh");
        setIsLoggedIn(false);
        setIsAdmin(false);
      });
  }, []);
// login when it happens
  const handleLoginSuccess = () => {
    setIsLoggedIn(true);
    api
      .get("/auth/user/")
      .then((res) => {
        setIsAdmin(!!res.data.is_staff);
        const completed = !!res.data.has_completed_questionnaire;
        setCurrentPage(completed ? "dash" : "questionnaire"); // it gives questionanire once user completes login but our idea was basically to not repeat it if user already signed up/joined once already and is in db
      })
      .catch(() => {
        setCurrentPage("dash");
      });
  };

  const handleLogout = () => {
    const refresh = localStorage.getItem("refresh");
    if (refresh) {
      api.post("/auth/logout/", { refresh }).catch(() => {});
    }
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    setIsLoggedIn(false);
    setIsAdmin(false);
    setCurrentPage("home");
  };

  const handleQuestionnaireComplete = () => {
    setCurrentPage("dash");
  };
//  rendering
// https://dev.to/rinkaku_ebe4e8e9933e0c269/steps-to-add-pagination-to-your-react-typescript-project-jm4
// 
  const renderPage = () => {
    switch (currentPage) {
      case "home":
        return <Home setCurrentPage={setCurrentPage} loggedIn={isLoggedIn}/>;
      case "about":
        return <About />;
      case "join":
        return <Register onRegistered={() => setCurrentPage("login")} />;
      case "login":
        return <Login onSuccess={handleLoginSuccess} />;
      case "questionnaire":
        return <Questionnaire onComplete={handleQuestionnaireComplete} />;
      case "dash":
        return <Dash />;
      case "profile":
      return <Profile />;
      case "checkin":
        return <CheckInMap />;
      default:
        return <Home setCurrentPage={setCurrentPage} loggedIn={isLoggedIn} />;
    }
  };

  return (
    <div>
      <Navigation
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        loggedIn={isLoggedIn}
        isAdmin={isAdmin}
        logout={handleLogout}
      />
      <div className="container mt-4">{renderPage()}</div>
    </div>
  );
};

export default App;
