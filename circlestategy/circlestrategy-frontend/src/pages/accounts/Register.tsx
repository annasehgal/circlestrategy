import React, { useState } from "react";
import axios from "axios";
import api from "../../api/axios";
import "../../Register.css";

// reference: https://axios-http.com/docs/intro
type Props = {
  onRegistered: () => void;
};

const Register: React.FC<Props> = ({ onRegistered }) => {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      alert("Passwords do not match!");
      return;
    }

    setLoading(true);
    try {
      await api.post("/auth/register/", {
        username,
        email,
        password,
        password2: confirmPassword,
      });
      alert("Registration successful! Please log in.");
      onRegistered();
    } catch (err: unknown) {
      console.error("Registration error:", err);
      let detail = "Registration failed.";

      if (axios.isAxiosError(err)) {
        console.log("Axios error status:", err.response?.status);
        console.log("Axios error data:", err.response?.data);

        const data = err.response?.data;
        if (data && typeof data === "object") {
          const obj = data as Record<string, unknown>;
          const maybeDetail = obj.detail;
          if (typeof maybeDetail === "string") {
            detail = maybeDetail;
          } else {
            // show whole object so you see field errors like {"username":["..."], "password":["..."]}
            detail = JSON.stringify(obj);
          }
        } else if (typeof data === "string") {
          // if Django returns HTML or a plain string
          detail = data;
        }
      }

      alert(detail);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-form">
      <h2>Join CircleStrategy</h2>
      <form onSubmit={handleRegister}>
        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />
        <input
          type="email"
          placeholder="Email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Confirm Password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />
        <button type="submit" disabled={loading}>
          {loading ? "Creating account..." : "Create Account"}
        </button>
      </form>
    </div>
  );
};

export default Register;
// export the forntend page and backend works with it