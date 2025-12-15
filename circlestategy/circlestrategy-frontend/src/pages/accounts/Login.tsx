import React, { useState } from "react";
import api from "../../api/axios"; // backendn apicall for working logic
import "../../Login.css";

type Props = {
  onSuccess: () => void;
};

const Login: React.FC<Props> = ({ onSuccess }) => { // https://stackoverflow.com/questions/46649162/how-do-i-know-whether-to-use-oncomplete-or-onsuccess
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => { // async login function
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post("/auth/login/", { username, password });
      localStorage.setItem("access", res.data.access);
      localStorage.setItem("refresh", res.data.refresh);
      onSuccess();
    } catch (err) {
      console.error(err);
      alert("Login failed! Check your username/password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-form">
      <h2>Login</h2>
      <form onSubmit={handleLogin}>
        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button type="submit" disabled={loading}>
          {loading ? "Logging in..." : "Login"}
        </button>
      </form>
    </div>
  );
};

export default Login;