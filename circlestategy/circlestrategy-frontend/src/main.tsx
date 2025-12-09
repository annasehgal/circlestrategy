import 'bootstrap/dist/css/bootstrap.min.css'; // this imports the bootstrap CSS (requireed for the assignment)
// import { StrictMode } from 'react'
import React from "react";
import { createRoot } from 'react-dom/client'
import './accounts.css'; // my custom css for login/logout/register/join
// import './index.css'
import App from './App'
import './components/Bootstrap'
import "./accounts.css";
import "./Dash.css";
import "./Questionnaire.css";
import "./About.css";

createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
