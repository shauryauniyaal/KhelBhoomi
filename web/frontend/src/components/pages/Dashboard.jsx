import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import Feed from "./Feed";
import ProfileDashboard from "./ProfileDashboard";
import ExplorePage from "./ExplorePage";
import { Button } from "../ui/button";
import { Avatar, AvatarFallback } from "../ui/avatar";
import { Card } from "../ui/card";
import {
  Search,
  Bell,
  LogOut,
  Home,
  User,
  MessageCircle,
  Trophy,
  Video,
} from "lucide-react";

const Dashboard = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState("feed");
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const location = useLocation();

  useEffect(() => {
    const tab = searchParams.get("tab");
    if (tab === "profile") {
      setActiveTab("profile");
    }
  }, [searchParams]);

  useEffect(() => {
    if (!location) return;
    if (location.pathname.startsWith("/feed") || location.pathname === "/") {
      setActiveTab("feed");
    } else if (location.pathname.startsWith("/explore")) {
      setActiveTab("explore");
    } else if (location.pathname.slice(1) === user?.username) {
      setActiveTab("profile");
    }
  }, [location, user]);

  const handleLogout = () => {
    logout();
    navigate("/auth");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-indigo-50 to-violet-100">
      <div className="absolute inset-0 bg-grid-pattern opacity-10"></div>

      <nav className="hidden">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-8">
              <div
                className="flex items-center space-x-3 cursor-pointer"
                onClick={() => {
                  if (user) {
                    navigate("/feed");
                  } else {
                    navigate("/");
                  }
                }}
              >
                <div className="p-2 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-xl shadow-lg">
                  <Trophy className="h-8 w-8 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
                    Khel Bhoomi
                  </h1>
                  <p className="text-xs text-purple-500 font-medium">
                    Sports Community
                  </p>
                </div>
              </div>

              <div className="hidden md:flex items-center space-x-2">
                <Button
                  variant={activeTab === "feed" ? "default" : "ghost"}
                  onClick={() => navigate("/feed")}
                  className={
                    activeTab === "feed"
                      ? "bg-gradient-to-r from-purple-500 to-indigo-500 text-white"
                      : "text-slate-600"
                  }
                >
                  <Home className="h-4 w-4 mr-2" />
                  Feed
                </Button>
                <Button
                  variant={activeTab === "profile" ? "default" : "ghost"}
                  onClick={() => navigate(`/${user.username}`)}
                  className={
                    activeTab === "profile"
                      ? "bg-gradient-to-r from-purple-500 to-indigo-500 text-white"
                      : "text-slate-600"
                  }
                >
                  <User className="h-4 w-4 mr-2" />
                  Profile
                </Button>
                <Button
                  variant={activeTab === "explore" ? "default" : "ghost"}
                  onClick={() => navigate("/explore")}
                  className={
                    activeTab === "explore"
                      ? "bg-gradient-to-r from-purple-500 to-indigo-500 text-white"
                      : "text-slate-600"
                  }
                >
                  <Search className="h-4 w-4 mr-2" />
                  Explore
                </Button>
                <Button
                  variant="ghost"
                  className="text-slate-600"
                  onClick={() => navigate("/messages")}
                >
                  <MessageCircle className="h-4 w-4 mr-2" />
                  Messages
                </Button>
                {user?.role === "athlete" && (
                  <Button
                    variant="ghost"
                    className="text-slate-600"
                    onClick={() => navigate("/athlete/upload-video")}
                  >
                    <Video className="h-4 w-4 mr-2" />
                    Upload Video
                  </Button>
                )}
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <Button variant="ghost" size="sm" className="text-slate-600">
                <Search className="h-5 w-5" />
              </Button>
              <Button variant="ghost" size="sm" className="text-slate-600">
                <Bell className="h-5 w-5" />
              </Button>

              <div className="flex items-center space-x-3">
                <Avatar className="h-10 w-10">
                  <AvatarFallback className="bg-gradient-to-r from-purple-500 to-indigo-500 text-white font-semibold">
                    {user?.full_name?.charAt(0) || user?.username?.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div className="hidden md:block">
                  <div className="text-sm font-medium text-slate-700">
                    {user?.full_name || user?.username}
                  </div>
                  <div className="text-xs text-purple-500 capitalize">
                    {user?.role}
                  </div>
                </div>
              </div>

              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="text-slate-600 hover:text-red-500 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <div className="relative z-10 container mx-auto py-8">
        {activeTab === "feed" && <Feed />}
        {activeTab === "profile" && <ProfileDashboard />}
        {activeTab === "explore" && <ExplorePage />}
      </div>
    </div>
  );
};

export default Dashboard;
