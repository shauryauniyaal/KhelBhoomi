import React, { useState, useEffect } from "react";
import axios from "axios";
import { API } from "../lib/api";

const AuthContext = React.createContext();

const DEMO_ATHLETE_USERNAME = "demo_athlete";
const DEMO_ATHLETE_SPORTS = [
  "Cricket",
  "Football",
  "Hockey",
  "Kabaddi",
  "Basketball",
  "Volleyball",
  "Badminton",
  "Athletics",
  "Swimming",
  "Wrestling",
  "Table Tennis",
  "Boxing",
  "Shooting",
  "Tennis",
];

const ensureUserSports = (userData) => {
  if (!userData) return userData;

  // Normalize sports field: prefer `sports`, fall back to `sports_interests` if present
  let sports = [];
  if (Array.isArray(userData.sports) && userData.sports.length > 0) {
    sports = userData.sports;
  } else if (
    Array.isArray(userData.sports_interests) &&
    userData.sports_interests.length > 0
  ) {
    sports = userData.sports_interests;
  }

  // Demo athlete: provide a rich default list when no sports are present
  if (
    userData.username === DEMO_ATHLETE_USERNAME &&
    (!Array.isArray(sports) || sports.length === 0)
  ) {
    sports = DEMO_ATHLETE_SPORTS;
  }

  return {
    ...userData,
    sports,
  };
};

export const useAuth = () => {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;
      fetchUserProfile();
    } else {
      setLoading(false);
    }
  }, [token]);

  const fetchUserProfile = async () => {
    try {
      const response = await axios.get(`${API}/users/me`);
      setUser(ensureUserSports(response.data));
    } catch (error) {
      console.error("Error fetching user profile:", error);
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = (tokenData) => {
    localStorage.setItem("token", tokenData.access_token);
    setToken(tokenData.access_token);
    setUser(ensureUserSports(tokenData.user));
    axios.defaults.headers.common[
      "Authorization"
    ] = `Bearer ${tokenData.access_token}`;
  };

  const logout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
    delete axios.defaults.headers.common["Authorization"];
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
