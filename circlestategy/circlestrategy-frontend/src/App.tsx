import React from "react"
import { useState } from "react";
import Navigation  from "./components/Navigation"
import Home from "./pages/Home"
import About from "./pages/accounts/About"
import Join from "./pages/accounts/Join"
import Login from "./pages/accounts/Login"

type Pages = "home" | "about" | "join" | "login";

const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<Pages>("home");
  const renderPage = () => {
    switch (currentPage) {
      case "home":
        return <Home />;
      case "about":
        return <About />;
      case "join":
        return <Join />;
      case "login":
        return <Login />;
      default:
        return <Home />;
    }
  };
  return (
    <div>
      <Navigation currentPage={currentPage} setCurrentPage={setCurrentPage} />
      <h1>This is Circle Strategy Frontend</h1>
      <div className="container mt-4">
        {renderPage()}
      </div>
    </div>
  )
}

export default App
