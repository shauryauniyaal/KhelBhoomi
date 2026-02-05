import React from "react";
import { useParams, Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import ProfileDashboard from "./ProfileDashboard";
import UserProfilePage from "./UserProfilePage";

const ProfileRoute = () => {
  const { username } = useParams();
  const { user } = useAuth();

  // If the username matches the current user, show ProfileDashboard
  // Otherwise, show UserProfilePage
  try {
    if (user && user.username === username) {
      // navigate to dashboard profile tab instead of rendering profile route directly
      return <Navigate to="/dashboard?tab=profile" replace />;
    }
    return <UserProfilePage />;
  } catch (err) {
    console.error("Error rendering profile route:", err);
    // Fallback to the user profile page to avoid a blank screen
    return <UserProfilePage />;
  }
};

export default ProfileRoute;
