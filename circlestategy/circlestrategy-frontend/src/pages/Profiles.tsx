// axios is used ot call backend and 
import { useEffect, useState } from "react";
import api from "../api/axios";
// user info
type UserInfo = {
  id: number;
  username: string;
  email: string;
};
// profile info page
type ProfileInfo = {
  id: number;
  bio: string;
  questionnaire: Record<string, unknown>; // questionnaire responses
  has_completed_questionnaire: boolean;
};

const Profile: React.FC = () => {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [profile, setProfile] = useState<ProfileInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get("/auth/user/"),
      api.get("/profile/questionnaire/"),
    ])
      .then(([userRes, profileRes]) => {
        setUser(userRes.data);
        setProfile(profileRes.data);
      })
      .catch((err) => {
        console.error("Profile load error:", err);
        alert("Could not load profile.");
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="container mt-4">Loading profile...</p>;
  }

  if (!user || !profile) {
    return <p className="container mt-4">Could not load profile.</p>;
  }

  return (
    <div className="container mt-4">

      {/* ---------- HEADER CARD ---------- */}
      <section
        className="p-3 mb-4"
        style={{
          background: "#f7f7f7",
          borderRadius: "12px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
        }}
      >
        <div className="d-flex align-items-center">
          <img
            src={`https://ui-avatars.com/api/?name=${user.username}`}
            alt="avatar"
            style={{
              width: "80px",
              height: "80px",
              borderRadius: "50%",
              marginRight: "1rem",
            }}
          />
          <div>
            <h3 style={{ margin: 0 }}>{user.username}</h3>
            <p className="text-muted" style={{ margin: 0 }}>
              {user.email}
            </p>
          </div>
        </div>
      </section>

      {/* ---------- ACCOUNT DETAILS ---------- */}
      <section className="mb-4">
        <h4>Account Details</h4>
        <p><strong>Username:</strong> {user.username}</p>
        <p><strong>Email:</strong> {user.email}</p>
      </section>

      {/* ---------- QUESTIONNAIRE STATUS ---------- */}
      <section className="mb-4">
        <h4>Questionnaire Status</h4>
        <p>
          {profile.has_completed_questionnaire
            ? "You have completed the onboarding questionnaire."
            : "You have not completed the questionnaire yet."}
        </p>

        {!profile.has_completed_questionnaire && (
          <button
            className="btn btn-primary"
            onClick={() => (window.location.href = "#questionnaire")}
          >
            Complete Questionnaire
          </button>
        )}
      </section>

      {/* ---------- USER PREFERENCES ---------- */}
      <section className="mb-4">
        <h4>Your Preferences</h4>

        {Object.entries(profile.questionnaire).length === 0 && (
          <p>No preferences saved yet.</p>
        )}

        {Object.entries(profile.questionnaire).map(([key, value]) => (
          <p key={key}>
            <strong>{key.replace(/_/g, " ")}:</strong> {String(value)}
          </p>
        ))}
      </section>

    </div>
  );
};

export default Profile;