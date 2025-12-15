import React from "react";
import type { Page } from "../App";
import { BACKEND_ORIGIN } from "../config"; // reference: ../config.ts and https://stackoverflow.com/questions/57496521/how-to-import-constants-from-another-file-on-typescript
// styling bootstrap here and login logout, logic
type NavigationProps = {
  currentPage: Page;
  setCurrentPage: (page: Page) => void;
  loggedIn: boolean;
  isAdmin: boolean;
  logout: () => void;
};

const Navigation: React.FC<NavigationProps> = ({
  currentPage,
  setCurrentPage,
  loggedIn,
  isAdmin,
  logout,
}) => {
  const protectedPages: Page[] = ["dash", "profile", "checkin", "questionnaire"];
  const handleProtectedClick = (page: Page) => {
    if (!loggedIn && protectedPages.includes(page)) {
      setCurrentPage("login");
    } else {
      setCurrentPage(page);
    }
  };

  const adminUrl = `${BACKEND_ORIGIN}/admin/`;

  return (
    <nav className="navbar navbar-expand-lg navbar-light bg-light mb-3">
      <a
        className="navbar-brand"
        href="#"
        onClick={() => setCurrentPage("home")}
      >
        CircleStrategy
      </a>
      <div className="collapse navbar-collapse">
        <ul className="navbar-nav mr-auto">
          <li className={`nav-item ${currentPage === "home" ? "active" : ""}`}>
            <a
              className="nav-link"
              href="#"
              onClick={() => setCurrentPage("home")}
            >
              Home
            </a>
          </li>
          <li className={`nav-item ${currentPage === "about" ? "active" : ""}`}>
            <a
              className="nav-link"
              href="#"
              onClick={() => setCurrentPage("about")}
            >
              About
            </a>
          </li>

          {!loggedIn && (
            <>
              <li
                className={`nav-item ${
                  currentPage === "login" ? "active" : ""
                }`}
              >
                <a
                  className="nav-link"
                  href="#"
                  onClick={() => setCurrentPage("login")}
                >
                  Login
                </a>
              </li>
              <li
                className={`nav-item ${
                  currentPage === "join" ? "active" : ""
                }`}
              >
                <a
                  className="nav-link"
                  href="#"
                  onClick={() => setCurrentPage("join")}
                >
                  Join
                </a>
              </li>
            </>
          )}

          {loggedIn && (
            <>
              <li
                className={`nav-item ${
                  currentPage === "dash" ? "active" : ""
                }`}
              >
                <a
                  className="nav-link"
                  href="#"
                  onClick={() => handleProtectedClick("dash")}
                >
                  Dashboard
                </a>
              </li>
              <li
                className={`nav-item ${
                  currentPage === "profile" ? "active" : ""
                }`}
              >
                <a
                  className="nav-link"
                  href="#"
                  onClick={() => handleProtectedClick("profile")}
                >
                  My Profile
                </a>
              </li>
                <li className={`nav-item ${currentPage === "checkin" ? "active" : ""}`}>
                  <a
                    className="nav-link"
                    href="#"
                    onClick={() => handleProtectedClick("checkin")}
                    >
                      Check-In
                  </a>
                </li>

              {isAdmin && (
                <li className="nav-item">
                  <a
                    className="nav-link"
                    href={adminUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Admin
                  </a>
                </li>
              )}

              <li className="nav-item">
                <a
                  className="nav-link"
                  href="#"
                  onClick={() => {
                    logout();
                  }}
                >
                  Logout
                </a>
              </li>
            </>
          )}
        </ul>
      </div>
    </nav>
  );
};

export default Navigation;
