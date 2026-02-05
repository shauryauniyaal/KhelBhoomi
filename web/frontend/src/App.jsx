import React from "react";
import "./App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "./components/ui/sonner";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Header from "./components/shared/Header";

import LandingPage from "./components/pages/LandingPage";
import FeaturesPage from "./components/pages/FeaturesPage";
import AboutPage from "./components/pages/AboutPage";
import AuthPage from "./components/pages/AuthPage";
import Dashboard from "./components/pages/Dashboard";
import Feed from "./components/pages/Feed";
import ExplorePage from "./components/pages/ExplorePage";
import MessagesPage from "./components/pages/MessagesPage";
import UserProfilePage from "./components/pages/UserProfilePage";
import ProfileRoute from "./components/pages/ProfileRoute";
import AthleteVideoUpload from "./components/pages/AthleteVideoUpload";
import TournamentsPage from "./components/pages/TournamentsPage";
import TournamentRegisterPage from "./components/pages/TournamentRegisterPage";
import AnnouncementsPage from "./components/pages/AnnouncementsPage";
import ReelsContainer from "./components/reels/ReelsContainer";

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-indigo-50 to-violet-100">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-2xl flex items-center justify-center mx-auto mb-4"></div>
          <p className="text-slate-600 font-medium">Loading Khel Bhoomi...</p>
        </div>
      </div>
    );
  }

  return user ? children : <Navigate to="/auth" />;
};

export default function App() {
  const Home = () => {
    const { user, loading } = useAuth();
    if (loading) return null;
    return user ? <Navigate to="/feed" replace /> : <LandingPage />;
  };

  return (
    <AuthProvider>
      <div className="App">
        <BrowserRouter>
          <Header />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route
              path="/feed"
              element={
                <ProtectedRoute>
                  <Feed />
                </ProtectedRoute>
              }
            />
            <Route
              path="/reels"
              element={
                <ProtectedRoute>
                  <ReelsContainer />
                </ProtectedRoute>
              }
            />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/features" element={<LandingPage />} />
            <Route path="/about" element={<LandingPage />} />
            <Route path="/tournaments" element={<TournamentsPage />} />
            <Route
              path="/tournaments/register"
              element={
                <ProtectedRoute>
                  <TournamentRegisterPage />
                </ProtectedRoute>
              }
            />
            {/* temporarily disabled auth */}
            <Route path="/dashboard" element={<Dashboard />} />
            {/* temporarily disabled auth */}
            <Route path="/messages" element={<MessagesPage />} />
            <Route
              path="/athlete/upload-video"
              element={<AthleteVideoUpload />}
            />
            <Route path="/upload/video" element={<AthleteVideoUpload />} />
            <Route path="/explore" element={<ExplorePage />} />
            <Route path="/announcements" element={<AnnouncementsPage />} />
            <Route
              path="/:username"
              element={
                <ProtectedRoute>
                  <ProfileRoute />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </BrowserRouter>
        <Toaster />
      </div>
    </AuthProvider>
  );
}
