import 'bootstrap/dist/css/bootstrap.min.css'; // this imports the bootstrap CSS (requireed for the assignment)
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './accounts.css'; // my custom css for login/logout/register/join
// import './index.css'
import App from './App'
import './components/Bootstrap'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
