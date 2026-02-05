import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom"; // <--- 1. Import createPortal
import axios from "axios";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../hooks/use-toast";
import { API } from "../../lib/api";
import { Button } from "../ui/button";
import { Avatar, AvatarFallback } from "../ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import {
  MapPin,
  Calendar,
  Edit,
  Award,
  Medal,
  TrendingUp,
  UserCheck,
  BookOpen,
  Trophy,
  Target,
  Plus,
  ChevronDown,
  ChevronUp,
  FileText,
  X,
} from "lucide-react";
import EditProfileModal from "./EditProfileModal";
import AddAchievementModal from "./AddAchievementModal";
import BackgroundEffect from "../shared/BackgroundEffect";

const ProfileDashboard = () => {
  const { user, login } = useAuth();
  const { toast } = useToast();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isAddAchievementModalOpen, setIsAddAchievementModalOpen] =
    useState(false);
  const [editingAchievement, setEditingAchievement] = useState(null);
  const [achievements, setAchievements] = useState([]);
  const [isAchievementsExpanded, setIsAchievementsExpanded] = useState(false);
  const [selectedCertificate, setSelectedCertificate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [postsCount, setPostsCount] = useState(0);

  useEffect(() => {
    if (user) {
      fetchAchievements();
      fetchPostsCount();
    }
  }, [user]);

  const fetchPostsCount = async () => {
    try {
      const response = await axios.get(`${API}/posts/user/${user._id}`);
      setPostsCount(response.data.length);
    } catch (error) {
      console.error("Error fetching posts count:", error);
    }
  };

  const fetchAchievements = async () => {
    try {
      const response = await axios.get(`${API}/achievements`);
      setAchievements(response.data);
    } catch (error) {
      console.error("Error fetching achievements:", error);
      if (error.response && error.response.status === 401) {
        // Token might be invalid, but we don't want to force logout immediately if it's just this endpoint
        // However, usually 401 means invalid token globally.
      }
    } finally {
      setLoading(false);
    }
  };

  const handleProfileUpdate = (updatedUser) => {
    login({
      user: updatedUser,
      access_token: localStorage.getItem("token"),
      token_type: "bearer",
    });
  };

  const handleAchievementAdded = () => {
    fetchAchievements();
  };

  const handleDeleteAchievement = async (achievementId) => {
    try {
      await axios.delete(`${API}/achievements/${achievementId}`);
      toast({
        title: "Achievement deleted",
        description: "Your achievement has been deleted successfully.",
      });
      fetchAchievements();
    } catch (error) {
      console.error("Error deleting achievement:", error);
      toast({
        title: "Error",
        description:
          error.response?.data?.msg || "Failed to delete achievement",
        variant: "destructive",
      });
    }
  };

  const displayAchievements = isAchievementsExpanded
    ? achievements
    : achievements.slice(0, 3);

  const AthleteProfile = () => (
    <div className="space-y-6">
      <Card className="bg-slate-900/50 backdrop-blur-md border border-slate-800 shadow-xl">
        <CardContent className="p-6">
          <div className="flex items-start space-x-6">
            <Avatar className="w-24 h-24 border-2 border-slate-700">
              {user?.profile_image || user?.avatar ? (
                <img
                  src={user.profile_image || user.avatar}
                  alt="Profile"
                  className="w-full h-full object-cover"
                />
              ) : (
                <AvatarFallback className="bg-gradient-to-r from-emerald-500 to-green-500 text-white text-2xl font-bold">
                  {user?.full_name?.charAt(0) || user?.username?.charAt(0)}
                </AvatarFallback>
              )}
            </Avatar>
            <div className="flex-1">
              <div className="flex items-center space-x-3 mb-2">
                <h1 className="text-3xl font-bold text-slate-100">
                  {user?.full_name || user?.username}
                </h1>
                <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20">
                  <Medal className="h-3 w-3 mr-1" />
                  Athlete
                </Badge>
              </div>
              <p className="text-slate-400 mb-4">
                {user?.bio ||
                  "Passionate athlete dedicated to excellence in sports"}
              </p>
              <div className="flex items-center space-x-4 text-sm text-slate-500">
                <div className="flex items-center space-x-1">
                  <MapPin className="h-4 w-4" />
                  <span>{user?.location || "Location not set"}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <Calendar className="h-4 w-4" />
                  <span>
                    Joined{" "}
                    {new Date(
                      user?.createdAt || user?.created_at || Date.now()
                    ).toLocaleDateString("en-IN", {
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>
              </div>
            </div>
            <Button
              className="bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/20"
              onClick={() => setIsEditModalOpen(true)}
            >
              <Edit className="h-4 w-4 mr-2" />
              Edit Profile
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-4 gap-4">
        <Card className="bg-slate-900/50 backdrop-blur-md border border-slate-800">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-blue-400 mb-1">
              {postsCount}
            </div>
            <div className="text-sm text-slate-500">Posts</div>
          </CardContent>
        </Card>
        <Card className="bg-slate-900/50 backdrop-blur-md border border-slate-800">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-green-400 mb-1">
              {user?.followers?.length || 0}
            </div>
            <div className="text-sm text-slate-500">Followers</div>
          </CardContent>
        </Card>
        <Card className="bg-slate-900/50 backdrop-blur-md border border-slate-800">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-purple-400 mb-1">
              {achievements.length}
            </div>
            <div className="text-sm text-slate-500">Achievements</div>
          </CardContent>
        </Card>
        <Card className="bg-slate-900/50 backdrop-blur-md border border-slate-800">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-indigo-400 mb-1">
              {user?.rating ? user.rating.toFixed(1) : "N/A"}
            </div>
            <div className="text-sm text-slate-500">Rating</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card className="bg-slate-900/50 backdrop-blur-md border border-slate-800">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center space-x-2 text-slate-100">
                <Award className="h-5 w-5 text-yellow-500" />
                <span>Achievements</span>
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsAddAchievementModalOpen(true)}
                className="text-purple-400 hover:text-purple-300 hover:bg-purple-500/10"
              >
                <Plus className="h-4 w-4 mr-1" />
                Add
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              <div className="text-center py-4 text-slate-500">
                Loading achievements...
              </div>
            ) : achievements.length === 0 ? (
              <div className="text-center py-8">
                <Trophy className="h-12 w-12 text-slate-700 mx-auto mb-3" />
                <p className="text-slate-500 mb-4">No achievements yet</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsAddAchievementModalOpen(true)}
                  className="bg-transparent border-slate-700 text-slate-300 hover:text-white"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Your First Achievement
                </Button>
              </div>
            ) : (
              <>
                {displayAchievements.map((achievement, index) => {
                  const bgColors = [
                    "bg-yellow-500/10 border-yellow-500/20",
                    "bg-blue-500/10 border-blue-500/20",
                    "bg-green-500/10 border-green-500/20",
                    "bg-purple-500/10 border-purple-500/20",
                    "bg-indigo-500/10 border-indigo-500/20",
                  ];
                  const iconColors = [
                    "text-yellow-500",
                    "text-blue-500",
                    "text-green-500",
                    "text-purple-500",
                    "text-indigo-500",
                  ];
                  const bgColor = bgColors[index % bgColors.length];
                  const iconColor = iconColors[index % iconColors.length];

                  return (
                    <div
                      key={achievement._id}
                      className={`flex items-start space-x-3 p-3 border rounded-lg ${bgColor}`}
                    >
                      <Trophy
                        className={`h-8 w-8 ${iconColor} flex-shrink-0 mt-0.5`}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-slate-200 mb-1">
                          {achievement.title}
                        </div>
                        <div className="text-sm text-slate-500 space-y-0.5">
                          <div>
                            {new Date(
                              achievement.achievement_date
                            ).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </div>
                          <div>{achievement.tournament_name}</div>
                          <div>{achievement.venue}</div>
                        </div>
                        {achievement.certificate_url && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="mt-2 text-xs bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700"
                            onClick={() => setSelectedCertificate(achievement)}
                          >
                            <FileText className="h-3 w-3 mr-1" />
                            View Certificate
                          </Button>
                        )}
                      </div>
                      <div className="flex items-center space-x-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0 text-blue-400 hover:text-blue-300 hover:bg-blue-500/10"
                          onClick={() => {
                            setEditingAchievement(achievement);
                            setIsAddAchievementModalOpen(true);
                          }}
                          title="Edit achievement"
                        >
                          <Edit className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0 text-red-400 hover:text-red-300 hover:bg-red-500/10"
                          onClick={() =>
                            handleDeleteAchievement(achievement._id)
                          }
                          title="Delete achievement"
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
                {achievements.length > 3 && (
                  <Button
                    variant="ghost"
                    className="w-full text-slate-500 hover:text-purple-400 hover:bg-slate-800/50"
                    onClick={() =>
                      setIsAchievementsExpanded(!isAchievementsExpanded)
                    }
                  >
                    {isAchievementsExpanded ? (
                      <>
                        <ChevronUp className="h-4 w-4 mr-2" />
                        Show Less
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-4 w-4 mr-2" />
                        Show All ({achievements.length} achievements)
                      </>
                    )}
                  </Button>
                )}
              </>
            )}
          </CardContent>
        </Card>

        <Card className="bg-slate-900/50 backdrop-blur-md border border-slate-800">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-slate-100">
              <TrendingUp className="h-5 w-5 text-green-500" />
              <span>Skills & Stats</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-sm font-medium text-slate-300">
                  Shooting Accuracy
                </span>
                <span className="text-sm text-slate-500">
                  {user?.stats?.shooting_accuracy || 0}%
                </span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2">
                <div
                  className="bg-blue-500 h-2 rounded-full shadow-[0_0_10px_rgba(59,130,246,0.5)]"
                  style={{
                    width: `${user?.stats?.shooting_accuracy || 0}%`,
                  }}
                ></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-sm font-medium text-slate-300">
                  Speed & Agility
                </span>
                <span className="text-sm text-slate-500">
                  {user?.stats?.speed_agility || 0}%
                </span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2">
                <div
                  className="bg-green-500 h-2 rounded-full shadow-[0_0_10px_rgba(34,197,94,0.5)]"
                  style={{
                    width: `${user?.stats?.speed_agility || 0}%`,
                  }}
                ></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-sm font-medium text-slate-300">
                  Team Work
                </span>
                <span className="text-sm text-slate-500">
                  {user?.stats?.team_work || 0}%
                </span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2">
                <div
                  className="bg-purple-500 h-2 rounded-full shadow-[0_0_10px_rgba(168,85,247,0.5)]"
                  style={{
                    width: `${user?.stats?.team_work || 0}%`,
                  }}
                ></div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  const ScoutProfile = () => (
    <div className="space-y-6">
      <Card className="bg-slate-900/50 backdrop-blur-md border border-slate-800 shadow-xl">
        <CardContent className="p-6">
          <div className="flex items-start space-x-6">
            <Avatar className="w-24 h-24 border-2 border-slate-700">
              {user?.profile_image || user?.avatar ? (
                <img
                  src={user.profile_image || user.avatar}
                  alt="Profile"
                  className="w-full h-full object-cover"
                />
              ) : null}
              <AvatarFallback className="bg-gradient-to-r from-green-500 to-emerald-500 text-white text-2xl font-bold">
                {user?.full_name?.charAt(0) || user?.username?.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <div className="flex items-center space-x-3 mb-2">
                <h1 className="text-3xl font-bold text-slate-100">
                  {user?.full_name || user?.username}
                </h1>
                <Badge className="bg-green-500/10 text-green-400 border-green-500/20">
                  <Target className="h-3 w-3 mr-1" />
                  Scout
                </Badge>
              </div>
              <p className="text-slate-400 mb-4">
                {user?.bio ||
                  "Professional scout discovering the next generation of sports talent"}
              </p>
              <div className="flex items-center space-x-4 text-sm text-slate-500">
                <div className="flex items-center space-x-1">
                  <MapPin className="h-4 w-4" />
                  <span>{user?.location || "Location not set"}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <Calendar className="h-4 w-4" />
                  <span>
                    Joined{" "}
                    {new Date(
                      user?.createdAt || user?.created_at || Date.now()
                    ).toLocaleDateString("en-IN", {
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>
              </div>
            </div>
            <Button
              className="bg-purple-600 hover:bg-purple-500 text-white"
              onClick={() => setIsEditModalOpen(true)}
            >
              <Edit className="h-4 w-4 mr-2" />
              Edit Profile
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-4 gap-4">
        <Card className="bg-slate-900/50 backdrop-blur-md border border-slate-800">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-green-400 mb-1">
              {user?.stats?.athletes_scouted || 0}
            </div>
            <div className="text-sm text-slate-500">Athletes Scouted</div>
          </CardContent>
        </Card>
        <Card className="bg-slate-900/50 backdrop-blur-md border border-slate-800">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-blue-400 mb-1">
              {user?.stats?.successful_placements || 0}
            </div>
            <div className="text-sm text-slate-500">Successful Placements</div>
          </CardContent>
        </Card>
        <Card className="bg-slate-900/50 backdrop-blur-md border border-slate-800">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-purple-400 mb-1">
              {user?.stats?.teams_connected || 0}
            </div>
            <div className="text-sm text-slate-500">Teams Connected</div>
          </CardContent>
        </Card>
        <Card className="bg-slate-900/50 backdrop-blur-md border border-slate-800">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-indigo-400 mb-1">
              {user?.stats?.athletes_scouted > 0
                ? Math.round(
                  (user?.stats?.successful_placements /
                    user?.stats?.athletes_scouted) *
                  100
                )
                : 0}
              %
            </div>
            <div className="text-sm text-slate-500">Success Rate</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card className="bg-slate-900/50 backdrop-blur-md border border-slate-800">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-slate-100">
              <UserCheck className="h-5 w-5 text-green-500" />
              <span>Recent Discoveries</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center space-x-3 p-3 bg-green-500/10 border border-green-500/20 rounded-lg">
              <Avatar className="w-10 h-10 border border-green-500/30">
                <AvatarFallback className="bg-blue-500 text-white">
                  RK
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="font-semibold text-slate-200">Rajesh Kumar</div>
                <div className="text-sm text-slate-500">
                  Basketball • 19 years • Mumbai
                </div>
              </div>
              <Badge
                variant="secondary"
                className="bg-green-500/20 text-green-400"
              >
                Recruited
              </Badge>
            </div>
            <div className="flex items-center space-x-3 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
              <Avatar className="w-10 h-10 border border-blue-500/30">
                <AvatarFallback className="bg-purple-500 text-white">
                  PS
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="font-semibold text-slate-200">Priya Sharma</div>
                <div className="text-sm text-slate-500">
                  Track & Field • 21 years • Delhi
                </div>
              </div>
              <Badge
                variant="secondary"
                className="bg-yellow-500/20 text-yellow-400"
              >
                In Review
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/50 backdrop-blur-md border border-slate-800">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-slate-100">
              <BookOpen className="h-5 w-5 text-purple-500" />
              <span>Expertise & Focus</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge className="bg-blue-500/20 text-blue-400 border border-blue-500/30">
                Basketball
              </Badge>
              <Badge className="bg-green-500/20 text-green-400 border border-green-500/30">
                Track & Field
              </Badge>
              <Badge className="bg-purple-500/20 text-purple-400 border border-purple-500/30">
                Swimming
              </Badge>
              <Badge className="bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                Football
              </Badge>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-slate-300">
                  Age Group
                </span>
                <span className="text-sm text-slate-500">16-25 years</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-slate-300">
                  Experience
                </span>
                <span className="text-sm text-slate-500">8+ years</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-slate-300">
                  Specialization
                </span>
                <span className="text-sm text-slate-500">
                  Youth Development
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  return (
    <>
      <div className="min-h-screen relative pt-24 md:pt-28">
        <BackgroundEffect />
        <div className="relative z-10 container mx-auto py-8">
          <div className="max-w-4xl mx-auto p-4">
            {user?.role === "athlete" ? (
              <AthleteProfile />
            ) : user?.role === "scout" ? (
              <ScoutProfile />
            ) : (
              <AthleteProfile />
            )}
          </div>
        </div>
      </div>
      <EditProfileModal
        user={user}
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onUpdate={handleProfileUpdate}
      />
      <AddAchievementModal
        isOpen={isAddAchievementModalOpen}
        onClose={() => {
          setIsAddAchievementModalOpen(false);
          setEditingAchievement(null);
        }}
        onSuccess={handleAchievementAdded}
        achievement={editingAchievement}
      />

      {/* 2. Certificate Viewer Modal Wrapped in Portal */}
      {selectedCertificate &&
        createPortal(
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-auto">
              <div className="sticky top-0 bg-slate-900 border-b border-slate-800 p-4 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-slate-100">
                  Certificate
                </h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedCertificate(null)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <div className="p-6">
                {selectedCertificate.certificate_url &&
                  (selectedCertificate.certificate_url.endsWith(".pdf") ||
                    selectedCertificate.certificate_url.includes("pdf") ? (
                    <iframe
                      src={
                        selectedCertificate.certificate_url.startsWith("http")
                          ? selectedCertificate.certificate_url
                          : `${API.replace(
                            "/api",
                            ""
                          )}${selectedCertificate.certificate_url}`
                      }
                      className="w-full h-[70vh] border border-slate-700 rounded-lg"
                      title="Certificate PDF"
                    />
                  ) : (
                    <img
                      src={
                        selectedCertificate.certificate_url.startsWith("http")
                          ? selectedCertificate.certificate_url
                          : `${API.replace(
                            "/api",
                            ""
                          )}${selectedCertificate.certificate_url}`
                      }
                      alt="Certificate"
                      className="w-full h-auto rounded-lg border border-slate-700"
                    />
                  ))}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export default ProfileDashboard;