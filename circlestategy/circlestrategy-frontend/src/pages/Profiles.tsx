import { useEffect, useState } from "react";
import api from "../api/axios";

type UserInfo = {
  id: number;
  username: string;
  email: string;
};

type ProfileInfo = {
  id: number;
  bio: string;
  questionnaire: Record<string, unknown>;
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
    return <p>Loading profile...</p>;
  }

  if (!user || !profile) {
    return <p>Could not load profile.</p>;
  }

  return (
    <div className="container">
      <h1>My Profile</h1>

      <section className="mb-4">
        <h3>Account</h3>
        <p><strong>Username:</strong> {user.username}</p>
        <p><strong>Email:</strong> {user.email}</p>
      </section>

      <section className="mb-4">
        <h3>Questionnaire Status</h3>
        <p>
          {profile.has_completed_questionnaire
            ? "You have completed the onboarding questionnaire."
            : "You have not completed the questionnaire yet."}
        </p>
      </section>

      <section>
        <h3>Your Preferences (raw)</h3>
        <pre style={{ textAlign: "left", background: "#f8f9fa", padding: "1rem", borderRadius: "8px" }}>
          {JSON.stringify(profile.questionnaire, null, 2)}
        </pre>
      </section>
    </div>
  );
};

export default Profile;
