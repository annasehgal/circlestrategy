// Reference for usage of TypeScript with React: https://blog.logrocket.com/how-to-use-typescript-react-tutorial-examples/


type NavigationProps = {
  currentPage: string;
  setCurrentPage: (page: "home" | "about" | "join" | "login" | "questionnaire" | "dash") => void;
};

// minimal navigation component similar to sudoku example without authentication for now
const Navigation: React.FC<NavigationProps> = ({ currentPage, setCurrentPage }) => {
  return (
    <nav className="navbar navbar-expand-lg navbar-light bg-light mb-3">
      <a className="navbar-brand" href="#" onClick={() => setCurrentPage("home")}>
        CircleStrategy
      </a>
      <div className="collapse navbar-collapse" id="navbarNav">
        <ul className="navbar-nav mr-auto">
          <li className="nav-item">
            <a className="nav-link" href="#" onClick={() => setCurrentPage("home")}>
              Home
            </a>
          </li>
          <li className="nav-item">
            <a className="nav-link" href="#" onClick={() => setCurrentPage("about")}>
              About
            </a>
          </li>
          <li className={`nav-item ${currentPage === "questionnaire" ? "active" : ""}`}>
            <a
              className="nav-link"
              href="#"
              onClick={() => setCurrentPage("questionnaire")}
            >
              Questionnaire
            </a>
          </li>
          <li className={`nav-item ${currentPage === "dash" ? "active" : ""}`}>
            <a
              className="nav-link"
              href="#"
              onClick={(e) => {e.preventDefault(); setCurrentPage("dash");}}
            >
              Dashboard
            </a>
          </li>

          <li className="nav-item">
            <a className="nav-link" href="#" onClick={() => setCurrentPage("login")}>
              Login
            </a>
          </li>
          <li className="nav-item">
            <a className="nav-link" href="#" onClick={() => setCurrentPage("join")}>
              Join
            </a>
          </li>
          <li className="nav-item">
            <a className="nav-link" href="/admin" target="_blank">
              Admin
            </a>
          </li>
        </ul>
      </div>
    </nav>
  );
};

export default Navigation;