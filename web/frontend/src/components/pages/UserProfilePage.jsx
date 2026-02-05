import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { API } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../hooks/use-toast";
import { Button } from "../ui/button";
import { Avatar, AvatarFallback } from "../ui/avatar";
import { Badge } from "../ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import {
  Calendar,
  Medal,
  Target,
  Heart,
  MessageCircle,
  Trophy,
  Share2,
  Award,
  MapPin,
  TrendingUp,
  UserCheck,
  BookOpen,
  FileText,
  X,
  ChevronDown,
  ChevronUp,
  Send,
  Trash2,
} from "lucide-react";
import { Input } from "../ui/input";
import AddAchievementModal from "./AddAchievementModal";
import EditProfileModal from "./EditProfileModal";

const UserProfilePage = () => {
  const { username } = useParams();
  const { user: currentUser, login } = useAuth();
  const navigate = useNavigate();
  const [profileUser, setProfileUser] = useState(null);
  const [userPosts, setUserPosts] = useState([]);
  const [achievements, setAchievements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [following, setFollowing] = useState(false);
  const [isAchievementsExpanded, setIsAchievementsExpanded] = useState(false);
  const [selectedCertificate, setSelectedCertificate] = useState(null);
  const [achievementModal, setAchievementModal] = useState({
    isOpen: false,
    achievement: null,
    saveOnSubmit: false,
    postId: null,
  });
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [comments, setComments] = useState({});
  const [newComment, setNewComment] = useState({});
  const [replyingTo, setReplyingTo] = useState({});
  const [newReply, setNewReply] = useState({});
  const { toast } = useToast();

  const resolveMediaUrl = (url) => {
    if (!url) return url;
    const low = String(url);
    if (
      low.startsWith("http") ||
      low.startsWith("blob:") ||
      low.startsWith("data:")
    )
      return url;
    return `${API.replace("/api", "")}${url}`;
  };

  useEffect(() => {
    if (username) {
      fetchUserProfile();
      fetchUserPosts();
    }
  }, [username]);

  useEffect(() => {
    if (profileUser && currentUser) {
      setFollowing(profileUser.followers?.includes(currentUser._id) || false);
    }
    if (profileUser) {
      fetchAchievements();
    }
  }, [profileUser, currentUser]);

  const fetchUserProfile = async () => {
    try {
      const response = await axios.get(`${API}/users/${username}`);
      setProfileUser(response.data);
    } catch (error) {
      console.error("Error fetching user profile:", error);
      toast({
        title: "Error",
        description: "User not found",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchUserPosts = async () => {
    try {
      // We need the user ID to fetch posts efficiently, but we only have username initially.
      // For now, we can fetch all posts and filter, OR wait for profileUser to be loaded.
      // Better approach: fetch profile first, then fetch posts using ID.
      // But to keep it simple and working with current flow:
      const allPostsResponse = await axios.get(`${API}/posts`);
      const filteredPosts = allPostsResponse.data.filter(
        (post) => post.username === username
      );
      setUserPosts(filteredPosts);
    } catch (error) {
      console.error("Error fetching user posts:", error);
    }
  };

  const fetchAchievements = async () => {
    if (!profileUser) return;
    try {
      const endpoint = `${API}/achievements/user/${profileUser._id}`;
      const response = await axios.get(endpoint);
      setAchievements(response.data);
    } catch (error) {
      console.error("Error fetching achievements:", error);
    }
  };

  const toggleFollow = async () => {
    try {
      if (following) {
        await axios.put(`${API}/users/unfollow/${profileUser._id}`);
        setProfileUser(prev => ({
          ...prev,
          followers: prev.followers.filter(id => id !== currentUser._id)
        }));
      } else {
        await axios.put(`${API}/users/follow/${profileUser._id}`);
        setProfileUser(prev => ({
          ...prev,
          followers: [...(prev.followers || []), currentUser._id]
        }));
      }
      setFollowing(!following);
      toast({
        title: following ? "Unfollowed" : "Following!",
        description: `You are ${following ? "no longer following" : "now following"
          } ${profileUser?.full_name || username}`,
      });
    } catch (error) {
      console.error("Error toggling follow:", error);
      toast({
        title: "Error",
        description: error.response?.data?.msg || "Failed to update follow status",
        variant: "destructive"
      });
    }
  };

  const openAchievementModal = ({
    saveOnSubmit = false,
    achievement = null,
    postId = null,
  }) => {
    setAchievementModal({ isOpen: true, achievement, saveOnSubmit, postId });
  };

  const handleAchievementModalSuccess = (ach) => {
    setAchievementModal({
      isOpen: false,
      achievement: null,
      saveOnSubmit: false,
      postId: null,
    });
    // When an achievement is added/edited on the profile page, refresh
    fetchAchievements();
  };

  const handleProfileUpdate = (updatedUser) => {
    // If updating current user's profile, update auth context and local profile
    if (currentUser?.username === updatedUser.username) {
      login({
        user: updatedUser,
        access_token: localStorage.getItem("token"),
        token_type: "bearer",
      });
    }
    setProfileUser(updatedUser);
  };

  const toggleComments = (postId) =>
    setComments((prev) => ({ ...prev, [postId]: !prev[postId] }));

  const addComment = async (postId) => {
    const commentText = newComment[postId]?.trim();
    if (!commentText) return;

    try {
      const response = await axios.post(`${API}/posts/${postId}/comments`, {
        text: commentText,
      });

      setUserPosts(
        userPosts.map((post) => {
          if (post._id === postId || post.id === postId) {
            return {
              ...post,
              comments: [...(post.comments || []), response.data],
            };
          }
          return post;
        })
      );

      setNewComment((prev) => ({ ...prev, [postId]: "" }));

      toast({
        title: "Comment added!",
        description: "Your comment has been posted.",
      });
    } catch (error) {
      console.error("Error adding comment:", error);
      toast({
        title: "Error",
        description: error.response?.data?.msg || "Failed to add comment",
        variant: "destructive",
      });
    }
  };

  const deleteComment = async (postId, commentId) => {
    try {
      await axios.delete(`${API}/posts/${postId}/comments/${commentId}`);

      setUserPosts(
        userPosts.map((post) => {
          if (post._id === postId || post.id === postId) {
            return {
              ...post,
              comments: (post.comments || []).filter(
                (c) => c._id !== commentId
              ),
            };
          }
          return post;
        })
      );

      toast({
        title: "Comment deleted",
        description: "Your comment has been deleted successfully.",
      });
    } catch (error) {
      console.error("Error deleting comment:", error);
      toast({
        title: "Error",
        description: error.response?.data?.msg || "Failed to delete comment",
        variant: "destructive",
      });
    }
  };

  const addReply = async (postId, commentId, replyId = null) => {
    const replyKey = replyId ? `${commentId}-${replyId}` : commentId;
    const replyText = newReply[replyKey]?.trim();
    if (!replyText) return;

    try {
      let response;
      if (replyId) {
        response = await axios.post(
          `${API}/posts/${postId}/comments/${commentId}/replies/${replyId}/replies`,
          {
            text: replyText,
          }
        );
      } else {
        response = await axios.post(
          `${API}/posts/${postId}/comments/${commentId}/replies`,
          {
            text: replyText,
          }
        );
      }

      setUserPosts(
        userPosts.map((post) => {
          if (post._id === postId || post.id === postId) {
            const updatedComments = (post.comments || []).map((comment) => {
              if (comment._id === commentId) {
                if (replyId) {
                  const updatedReplies = (comment.replies || []).map(
                    (reply) => {
                      if (reply._id === replyId) {
                        return {
                          ...reply,
                          replies: [...(reply.replies || []), response.data],
                        };
                      }
                      return reply;
                    }
                  );
                  return {
                    ...comment,
                    replies: updatedReplies,
                  };
                } else {
                  return {
                    ...comment,
                    replies: [...(comment.replies || []), response.data],
                  };
                }
              }
              return comment;
            });
            return {
              ...post,
              comments: updatedComments,
            };
          }
          return post;
        })
      );

      setNewReply((prev) => {
        const updated = { ...prev };
        delete updated[replyKey];
        return updated;
      });
      setReplyingTo((prev) => {
        const updated = { ...prev };
        delete updated[replyKey];
        return updated;
      });

      toast({
        title: "Reply added!",
        description: "Your reply has been posted.",
      });
    } catch (error) {
      console.error("Error adding reply:", error);
      toast({
        title: "Error",
        description: error.response?.data?.msg || "Failed to add reply",
        variant: "destructive",
      });
    }
  };

  const toggleLike = async (postId, commentId = null, replyId = null) => {
    try {
      let response;
      if (replyId) {
        response = await axios.post(
          `${API}/posts/${postId}/comments/${commentId}/replies/${replyId}/like`
        );
      } else if (commentId) {
        response = await axios.post(
          `${API}/posts/${postId}/comments/${commentId}/like`
        );
      } else {
        response = await axios.post(`${API}/posts/${postId}/like`);
      }

      setUserPosts(
        userPosts.map((post) => {
          if (post._id === postId || post.id === postId) {
            if (replyId) {
              const updatedComments = (post.comments || []).map((comment) => {
                if (comment._id === commentId) {
                  const updatedReplies = (comment.replies || []).map(
                    (reply) => {
                      if (reply._id === replyId) {
                        return {
                          ...reply,
                          likes: response.data.likes,
                        };
                      }
                      return reply;
                    }
                  );
                  return {
                    ...comment,
                    replies: updatedReplies,
                  };
                }
                return comment;
              });
              return {
                ...post,
                comments: updatedComments,
              };
            } else if (commentId) {
              const updatedComments = (post.comments || []).map((comment) => {
                if (comment._id === commentId) {
                  return {
                    ...comment,
                    likes: response.data.likes,
                  };
                }
                return comment;
              });
              return {
                ...post,
                comments: updatedComments,
              };
            } else {
              return {
                ...post,
                likes: response.data.likes,
              };
            }
          }
          return post;
        })
      );
    } catch (error) {
      console.error("Error toggling like:", error);
      toast({
        title: "Error",
        description: error.response?.data?.msg || "Failed to like",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-indigo-50 to-violet-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Trophy className="h-8 w-8 text-white animate-pulse" />
          </div>
          <p className="text-slate-600 font-medium">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!profileUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-indigo-50 to-violet-100 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-slate-800 mb-4">
            User Not Found
          </h1>
          <Button onClick={() => navigate("/feed")}>Back to Feed</Button>
        </div>
      </div>
    );
  }

  const getRoleColor = (role) => {
    switch (role) {
      case "athlete":
        return "bg-blue-100 text-blue-700 border-blue-200";
      case "scout":
        return "bg-green-100 text-green-700 border-green-200";
      case "fan":
        return "bg-purple-100 text-purple-700 border-purple-200";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  const getRoleIcon = (role) => {
    switch (role) {
      case "athlete":
        return <Medal className="h-4 w-4" />;
      case "scout":
        return <Target className="h-4 w-4" />;
      case "fan":
        return <Heart className="h-4 w-4" />;
      default:
        return null;
    }
  };

  const isOwnProfile = currentUser?.username === username;
  const displayAchievements = isAchievementsExpanded
    ? achievements
    : achievements.slice(0, 3);

  const AthleteProfile = () => (
    <div className="space-y-6">
      <Card className="glass-card border-0 shadow-lg">
        <CardContent className="p-6">
          <div className="flex items-start space-x-6">
            <Avatar className="w-24 h-24">
              {profileUser.profile_image || profileUser.avatar ? (
                <img
                  src={resolveMediaUrl(profileUser.profile_image || profileUser.avatar)}
                  alt={profileUser.full_name}
                  className="w-full h-full object-cover rounded-full"
                />
              ) : (
                <AvatarFallback className="bg-gradient-to-r from-blue-500 to-cyan-500 text-white text-2xl font-bold">
                  {profileUser?.full_name?.charAt(0) ||
                    profileUser?.username?.charAt(0)}
                </AvatarFallback>
              )}
            </Avatar>
            <div className="flex-1">
              <div className="flex items-center space-x-3 mb-2">
                <h1 className="text-3xl font-bold text-slate-800">
                  {profileUser?.full_name || profileUser?.username}
                </h1>
                <Badge className="bg-blue-100 text-blue-700 border-blue-200">
                  <Medal className="h-3 w-3 mr-1" />
                  Athlete
                </Badge>
              </div>
              <p className="text-slate-600 mb-4">
                {profileUser?.bio ||
                  "Passionate athlete dedicated to excellence in sports"}
              </p>
              <div className="flex items-center space-x-4 text-sm text-slate-500">
                <div className="flex items-center space-x-1">
                  <MapPin className="h-4 w-4" />
                  <span>{profileUser?.location || "Location not set"}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <Calendar className="h-4 w-4" />
                  <span>
                    Joined{" "}
                    {new Date(profileUser?.createdAt || profileUser?.created_at || Date.now()).toLocaleDateString(
                      "en-IN",
                      {
                        month: "short",
                        year: "numeric",
                      }
                    )}
                  </span>
                </div>
              </div>
            </div>
            {!isOwnProfile && (
              <div className="flex items-center space-x-3">
                <Button
                  onClick={toggleFollow}
                  className={
                    following
                      ? "border-purple-200 text-purple-600 hover:bg-purple-50"
                      : "bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-600 hover:to-indigo-600 text-white"
                  }
                  variant={following ? "outline" : "default"}
                >
                  {following ? "Following" : "Follow"}
                </Button>
                <Button variant="outline" onClick={() => navigate("/messages", { state: { startChatWith: profileUser } })}>
                  <MessageCircle className="h-4 w-4 mr-2" />
                  Message
                </Button>
              </div>
            )}
            {isOwnProfile && (
              <div className="flex items-center space-x-3">
                <Button
                  className="bg-purple-500 hover:bg-purple-600 text-white"
                  onClick={() => setIsEditModalOpen(true)}
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit Profile
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-purple-600 hover:text-purple-700 hover:bg-purple-50"
                  onClick={() =>
                    openAchievementModal({
                      saveOnSubmit: true,
                      achievement: null,
                      postId: null,
                    })
                  }
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add Achievement
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-4 gap-4">
        <Card className="glass-card border-0 shadow-lg">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-blue-600 mb-1">
              {userPosts.length}
            </div>
            <div className="text-sm text-slate-600">Posts</div>
          </CardContent>
        </Card>
        <Card className="glass-card border-0 shadow-lg">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-green-600 mb-1">{profileUser?.followers?.length || 0}</div>
            <div className="text-sm text-slate-600">Followers</div>
          </CardContent>
        </Card>
        <Card className="glass-card border-0 shadow-lg">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-purple-600 mb-1">
              {achievements.length}
            </div>
            <div className="text-sm text-slate-600">Achievements</div>
          </CardContent>
        </Card>
        <Card className="glass-card border-0 shadow-lg">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-indigo-600 mb-1">{profileUser?.rating ? profileUser.rating.toFixed(1) : "N/A"}</div>
            <div className="text-sm text-slate-600">Rating</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {(achievements.length > 0 || isOwnProfile || profileUser?.role === "athlete") && (
          <Card className="glass-card border-0 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Award className="h-5 w-5 text-yellow-500" />
                <span>Achievements</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {achievements.length === 0 ? (
                <div className="text-center py-8">
                  <Trophy className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                  <p className="text-slate-500">No achievements yet</p>
                </div>
              ) : (
                <>
                  {displayAchievements.map((achievement, index) => {
                    const bgColors = [
                      "bg-yellow-50",
                      "bg-blue-50",
                      "bg-green-50",
                      "bg-purple-50",
                      "bg-indigo-50",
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
                        className={`flex items-start space-x-3 p-3 ${bgColor} rounded-lg`}
                      >
                        <Trophy
                          className={`h-8 w-8 ${iconColor} flex-shrink-0 mt-0.5`}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="font-bold text-slate-800 mb-1">
                            {achievement.title}
                          </div>
                          <div className="text-sm text-slate-600 space-y-0.5">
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
                              className="mt-2 text-xs"
                              onClick={() => setSelectedCertificate(achievement)}
                            >
                              <FileText className="h-3 w-3 mr-1" />
                              View Certificate
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {achievements.length > 3 && (
                    <Button
                      variant="ghost"
                      className="w-full text-slate-600 hover:text-purple-600"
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
        )}

        <Card className="glass-card border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <TrendingUp className="h-5 w-5 text-green-500" />
              <span>Skills & Stats</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {profileUser?.role === "athlete" ? (
              <>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-sm font-medium">Shooting Accuracy</span>
                    <span className="text-sm text-slate-600">
                      {profileUser?.stats?.shooting_accuracy || 0}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2">
                    <div
                      className="bg-blue-500 h-2 rounded-full"
                      style={{
                        width: `${profileUser?.stats?.shooting_accuracy || 0}%`,
                      }}
                    ></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-sm font-medium">Speed & Agility</span>
                    <span className="text-sm text-slate-600">
                      {profileUser?.stats?.speed_agility || 0}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2">
                    <div
                      className="bg-green-500 h-2 rounded-full"
                      style={{
                        width: `${profileUser?.stats?.speed_agility || 0}%`,
                      }}
                    ></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-sm font-medium">Team Work</span>
                    <span className="text-sm text-slate-600">
                      {profileUser?.stats?.team_work || 0}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2">
                    <div
                      className="bg-purple-500 h-2 rounded-full"
                      style={{
                        width: `${profileUser?.stats?.team_work || 0}%`,
                      }}
                    ></div>
                  </div>
                </div>
              </>
            ) : profileUser?.role === "scout" ? (
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-2 bg-slate-50 rounded-lg">
                  <div className="text-xl font-bold text-green-600">
                    {profileUser?.stats?.athletes_scouted || 0}
                  </div>
                  <div className="text-xs text-slate-500">Athletes Scouted</div>
                </div>
                <div className="text-center p-2 bg-slate-50 rounded-lg">
                  <div className="text-xl font-bold text-blue-600">
                    {profileUser?.stats?.successful_placements || 0}
                  </div>
                  <div className="text-xs text-slate-500">Placements</div>
                </div>
                <div className="text-center p-2 bg-slate-50 rounded-lg">
                  <div className="text-xl font-bold text-purple-600">
                    {profileUser?.stats?.teams_connected || 0}
                  </div>
                  <div className="text-xs text-slate-500">Teams</div>
                </div>
              </div>
            ) : (
              <p className="text-slate-500 text-center">No stats available.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );

  const ScoutProfile = () => (
    <div className="space-y-6">
      <Card className="glass-card border-0 shadow-lg">
        <CardContent className="p-6">
          <div className="flex items-start space-x-6">
            <Avatar className="w-24 h-24">

              {profileUser.profile_image || profileUser.avatar ? (
                <img
                  src={resolveMediaUrl(profileUser.profile_image || profileUser.avatar)}
                  alt={profileUser.full_name}
                  className="w-full h-full object-cover rounded-full"
                />
              ) : (
                <AvatarFallback className="bg-gradient-to-r from-green-500 to-emerald-500 text-white text-2xl font-bold">
                  {profileUser?.full_name?.charAt(0) ||
                    profileUser?.username?.charAt(0)}
                </AvatarFallback>
              )}
            </Avatar>
            <div className="flex-1">
              <div className="flex items-center space-x-3 mb-2">
                <h1 className="text-3xl font-bold text-slate-800">
                  {profileUser?.full_name || profileUser?.username}
                </h1>
                <Badge className="bg-green-100 text-green-700 border-green-200">
                  <Target className="h-3 w-3 mr-1" />
                  Scout
                </Badge>
              </div>
              <p className="text-slate-600 mb-4">
                {profileUser?.bio ||
                  "Professional scout discovering the next generation of sports talent"}
              </p>
              <div className="flex items-center space-x-4 text-sm text-slate-500">
                <div className="flex items-center space-x-1">
                  <MapPin className="h-4 w-4" />
                  <span>{profileUser?.location || "Delhi, India"}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <Calendar className="h-4 w-4" />
                  <span>
                    Joined{" "}
                    {new Date(profileUser?.created_at).toLocaleDateString(
                      "en-IN",
                      {
                        month: "short",
                        year: "numeric",
                      }
                    )}
                  </span>
                </div>
              </div>
            </div>
            {!isOwnProfile && (
              <div className="flex items-center space-x-3">
                <Button
                  onClick={toggleFollow}
                  className={
                    following
                      ? "border-purple-200 text-purple-600 hover:bg-purple-50"
                      : "bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-600 hover:to-indigo-600 text-white"
                  }
                  variant={following ? "outline" : "default"}
                >
                  {following ? "Following" : "Follow"}
                </Button>
                <Button variant="outline" onClick={() => navigate("/messages", { state: { startChatWith: profileUser } })}>
                  <MessageCircle className="h-4 w-4 mr-2" />
                  Message
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-4 gap-4">
        <Card className="glass-card border-0 shadow-lg">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-green-600 mb-1">89</div>
            <div className="text-sm text-slate-600">Athletes Scouted</div>
          </CardContent>
        </Card>
        <Card className="glass-card border-0 shadow-lg">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-blue-600 mb-1">23</div>
            <div className="text-sm text-slate-600">Successful Placements</div>
          </CardContent>
        </Card>
        <Card className="glass-card border-0 shadow-lg">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-purple-600 mb-1">15</div>
            <div className="text-sm text-slate-600">Teams Connected</div>
          </CardContent>
        </Card>
        <Card className="glass-card border-0 shadow-lg">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-indigo-600 mb-1">95%</div>
            <div className="text-sm text-slate-600">Success Rate</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card className="glass-card border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <UserCheck className="h-5 w-5 text-green-500" />
              <span>Recent Discoveries</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center space-x-3 p-3 bg-green-50 rounded-lg">
              <Avatar className="w-10 h-10">
                <AvatarFallback className="bg-blue-500 text-white">
                  RK
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="font-semibold">Rajesh Kumar</div>
                <div className="text-sm text-slate-600">
                  Basketball • 19 years • Mumbai
                </div>
              </div>
              <Badge
                variant="secondary"
                className="bg-green-100 text-green-600"
              >
                Recruited
              </Badge>
            </div>
            <div className="flex items-center space-x-3 p-3 bg-blue-50 rounded-lg">
              <Avatar className="w-10 h-10">
                <AvatarFallback className="bg-purple-500 text-white">
                  PS
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="font-semibold">Priya Sharma</div>
                <div className="text-sm text-slate-600">
                  Track & Field • 21 years • Delhi
                </div>
              </div>
              <Badge
                variant="secondary"
                className="bg-yellow-100 text-yellow-600"
              >
                In Review
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <BookOpen className="h-5 w-5 text-purple-500" />
              <span>Expertise & Focus</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge className="bg-blue-100 text-blue-600">Basketball</Badge>
              <Badge className="bg-green-100 text-green-600">
                Track & Field
              </Badge>
              <Badge className="bg-purple-100 text-purple-600">Swimming</Badge>
              <Badge className="bg-indigo-100 text-indigo-600">Football</Badge>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Age Group</span>
                <span className="text-sm text-slate-600">16-25 years</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Experience</span>
                <span className="text-sm text-slate-600">8+ years</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Specialization</span>
                <span className="text-sm text-slate-600">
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
      <div className="min-h-screen bg-slate-950 pt-28 pb-10 relative overflow-hidden text-slate-200">
        <div className="absolute inset-0 bg-grid-pattern opacity-10"></div>

        <div className="relative z-10 container mx-auto px-4 py-8 max-w-4xl">
          {profileUser?.role === "athlete" ? (
            <AthleteProfile />
          ) : profileUser?.role === "scout" ? (
            <ScoutProfile />
          ) : (
            <AthleteProfile />
          )}

          <div className="space-y-6 mt-8">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-800">
                Posts by {profileUser.full_name || profileUser.username}
              </h2>
              <Badge
                variant="secondary"
                className="bg-slate-100 text-slate-600"
              >
                {userPosts.length} {userPosts.length === 1 ? "Post" : "Posts"}
              </Badge>
            </div>
            {userPosts.length > 0 ? (
              <div className="space-y-6">
                {userPosts.map((post) => (
                  <Card
                    key={post._id}
                    className="glass-card border-0 shadow-lg hover:shadow-xl transition-all duration-300"
                  >
                    <CardContent className="p-0">
                      <div className="p-6 pb-4">
                        <div className="flex items-start space-x-4">
                          <Avatar className="w-12 h-12">
                            {profileUser.profile_image || profileUser.avatar ? (
                              <img
                                src={resolveMediaUrl(profileUser.profile_image || profileUser.avatar)}
                                alt={profileUser.full_name}
                                className="w-full h-full object-cover rounded-full"
                              />
                            ) : (
                              <AvatarFallback
                                className={`font-semibold text-white ${profileUser.role === "athlete"
                                  ? "bg-blue-500"
                                  : profileUser.role === "scout"
                                    ? "bg-green-500"
                                    : "bg-purple-500"
                                  }`}
                              >
                                {profileUser.username?.charAt(0)}
                              </AvatarFallback>
                            )}
                          </Avatar>
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-1">
                              <h4 className="font-semibold text-slate-800 text-lg">
                                {profileUser.full_name || profileUser.username}
                              </h4>
                              <Badge
                                className={`text-xs px-2 py-1 border ${getRoleColor(
                                  profileUser.role
                                )}`}
                              >
                                <span className="flex items-center space-x-1">
                                  {getRoleIcon(profileUser.role)}
                                  <span className="capitalize">
                                    {profileUser.role}
                                  </span>
                                </span>
                              </Badge>
                            </div>
                            <p className="text-sm text-slate-500">
                              {new Date(post.created_at).toLocaleDateString(
                                "en-IN",
                                {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                }
                              )}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="px-6 pb-4">
                        <p className="text-slate-700 text-lg leading-relaxed mb-4">
                          {post.content}
                        </p>
                        {post.image_url && (
                          <div className="mb-4 rounded-xl overflow-hidden">
                            <img
                              src={resolveMediaUrl(post.image_url)}
                              alt="Post content"
                              className="w-full h-auto max-h-96 object-cover"
                            />
                          </div>
                        )}
                        {post.video_url && (
                          <div className="mb-4 rounded-xl overflow-hidden bg-slate-900">
                            <video
                              src={resolveMediaUrl(post.video_url)}
                              controls
                              className="w-full h-auto max-h-96"
                            >
                              Your browser does not support the video tag.
                            </video>
                          </div>
                        )}
                        {post.sports_tags && post.sports_tags.length > 0 && (
                          <div className="flex flex-wrap gap-2 mb-4">
                            {post.sports_tags.map((tag, index) => (
                              <Badge
                                key={index}
                                variant="secondary"
                                className="text-xs bg-purple-100 text-purple-600 hover:bg-purple-200 cursor-pointer"
                              >
                                #{tag}
                              </Badge>
                            ))}
                          </div>
                        )}
                        {post.achievement && (
                          <div className="mb-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-yellow-600 hover:bg-yellow-50"
                              onClick={() =>
                                openAchievementModal({
                                  saveOnSubmit: isOwnProfile,
                                  achievement: post.achievement,
                                  postId: post._id,
                                })
                              }
                            >
                              <Award className="h-4 w-4 mr-2" />
                              Show achievement
                            </Button>
                          </div>
                        )}
                      </div>
                      <div className="border-t border-slate-100 p-4">
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center space-x-6">
                            <Button
                              variant="ghost"
                              size="sm"
                              className={`transition-colors ${post.likes?.includes(currentUser?.username)
                                ? "text-red-500 bg-red-50"
                                : "hover:text-red-500 hover:bg-red-50"
                                }`}
                              onClick={() => toggleLike(post._id)}
                            >
                              <Heart
                                className={`h-5 w-5 mr-2 ${post.likes?.includes(currentUser?.username)
                                  ? "fill-current"
                                  : ""
                                  }`}
                              />
                              <span className="font-medium">
                                {post.likes?.length || 0}
                              </span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="hover:text-blue-500 hover:bg-blue-50 transition-colors"
                              onClick={() => toggleComments(post._id)}
                            >
                              <MessageCircle className="h-5 w-5 mr-2" />
                              <span className="font-medium">
                                {post.comments?.length || 0}
                              </span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="hover:text-green-500 hover:bg-green-50 transition-colors"
                            >
                              <Share2 className="h-5 w-5 mr-2" />
                              Share
                            </Button>
                          </div>
                        </div>
                        {comments[post._id] && (
                          <div className="space-y-4 border-t border-slate-100 pt-4">
                            <div className="flex items-center space-x-3">
                              <Avatar className="w-8 h-8">
                                {currentUser?.profile_image || currentUser?.avatar ? (
                                  <img
                                    src={currentUser.profile_image || currentUser.avatar}
                                    alt="User"
                                    className="w-full h-full object-cover"
                                  />
                                ) : null}
                                <AvatarFallback className="bg-purple-100 text-purple-600 text-sm">
                                  {currentUser?.full_name?.charAt(0) ||
                                    currentUser?.username?.charAt(0)}
                                </AvatarFallback>
                              </Avatar>
                              <div className="flex-1 flex items-center space-x-2">
                                <Input
                                  placeholder="Write a comment..."
                                  value={newComment[post._id] || ""}
                                  onChange={(e) =>
                                    setNewComment((prev) => ({
                                      ...prev,
                                      [post._id]: e.target.value,
                                    }))
                                  }
                                  className="border-slate-200"
                                  onKeyPress={(e) => {
                                    if (e.key === "Enter") {
                                      addComment(post._id);
                                    }
                                  }}
                                />
                                <Button
                                  size="sm"
                                  onClick={() => addComment(post._id)}
                                  className="bg-purple-500 hover:bg-purple-600 text-white"
                                >
                                  <Send className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                            <div className="space-y-3">
                              {post.comments && post.comments.length > 0 ? (
                                post.comments.map((comment) => {
                                  const replyKey = comment._id;
                                  const isReplying = replyingTo[replyKey];
                                  return (
                                    <div
                                      key={comment._id || comment.id}
                                      className="flex items-start space-x-3"
                                    >
                                      <Avatar className="w-8 h-8 cursor-pointer hover:opacity-80">
                                        <AvatarFallback className="bg-blue-100 text-blue-600 text-sm">
                                          {comment.user?.username?.charAt(0) ||
                                            comment.username?.charAt(0) ||
                                            "U"}
                                        </AvatarFallback>
                                      </Avatar>
                                      <div className="flex-1">
                                        <div className="bg-slate-50 rounded-lg p-3">
                                          <div className="flex items-center justify-between mb-1">
                                            <div className="flex items-center space-x-2">
                                              <span className="font-semibold text-sm hover:text-purple-600 cursor-pointer">
                                                {comment.user?.username ||
                                                  comment.username}
                                              </span>
                                              {comment.user_role && (
                                                <Badge
                                                  className={`text-xs px-2 py-1 border ${getRoleColor(
                                                    comment.user_role
                                                  )}`}
                                                >
                                                  <span className="capitalize">
                                                    {comment.user_role}
                                                  </span>
                                                </Badge>
                                              )}
                                            </div>
                                            {currentUser &&
                                              (comment.username ===
                                                currentUser.username ||
                                                comment.user?.username ===
                                                currentUser.username) && (
                                                <Button
                                                  variant="ghost"
                                                  size="sm"
                                                  className="h-6 w-6 p-0 text-red-500 hover:text-red-600 hover:bg-red-50"
                                                  onClick={() =>
                                                    deleteComment(
                                                      post._id,
                                                      comment._id
                                                    )
                                                  }
                                                >
                                                  <Trash2 className="h-3 w-3" />
                                                </Button>
                                              )}
                                          </div>
                                          <p className="text-sm text-slate-700">
                                            {comment.text}
                                          </p>
                                        </div>
                                        <div className="flex items-center space-x-4 mt-2 text-xs text-slate-500">
                                          <button
                                            className={`hover:text-purple-600 flex items-center space-x-1 ${comment.likes?.includes(
                                              currentUser?.username
                                            )
                                              ? "text-red-500"
                                              : ""
                                              }`}
                                            onClick={() =>
                                              toggleLike(post._id, comment._id)
                                            }
                                          >
                                            <Heart
                                              className={`h-3 w-3 ${comment.likes?.includes(
                                                currentUser?.username
                                              )
                                                ? "fill-current"
                                                : ""
                                                }`}
                                            />
                                            <span>
                                              {comment.likes?.length || 0}
                                            </span>
                                          </button>
                                          <button
                                            className="hover:text-purple-600"
                                            onClick={() =>
                                              setReplyingTo((prev) => ({
                                                ...prev,
                                                [replyKey]: !prev[replyKey],
                                              }))
                                            }
                                          >
                                            Reply
                                          </button>
                                          {comment.created_at && (
                                            <span>
                                              {new Date(
                                                comment.created_at
                                              ).toLocaleDateString("en-IN", {
                                                day: "numeric",
                                                month: "short",
                                                hour: "2-digit",
                                                minute: "2-digit",
                                              })}
                                            </span>
                                          )}
                                        </div>

                                        {isReplying && (
                                          <div className="mt-3 ml-4 flex items-center space-x-2">
                                            <Input
                                              placeholder="Write a reply..."
                                              value={newReply[replyKey] || ""}
                                              onChange={(e) =>
                                                setNewReply((prev) => ({
                                                  ...prev,
                                                  [replyKey]: e.target.value,
                                                }))
                                              }
                                              className="border-slate-200 text-sm"
                                              onKeyPress={(e) => {
                                                if (e.key === "Enter") {
                                                  addReply(
                                                    post._id,
                                                    comment._id
                                                  );
                                                }
                                              }}
                                            />
                                            <Button
                                              size="sm"
                                              onClick={() =>
                                                addReply(post._id, comment._id)
                                              }
                                              className="bg-purple-500 hover:bg-purple-600 text-white"
                                            >
                                              <Send className="h-3 w-3" />
                                            </Button>
                                            <Button
                                              variant="ghost"
                                              size="sm"
                                              onClick={() => {
                                                setReplyingTo((prev) => {
                                                  const updated = { ...prev };
                                                  delete updated[replyKey];
                                                  return updated;
                                                });
                                                setNewReply((prev) => {
                                                  const updated = { ...prev };
                                                  delete updated[replyKey];
                                                  return updated;
                                                });
                                              }}
                                            >
                                              Cancel
                                            </Button>
                                          </div>
                                        )}

                                        {comment.replies &&
                                          comment.replies.length > 0 && (
                                            <div className="mt-3 ml-4 space-y-3 border-l-2 border-slate-200 pl-4">
                                              {comment.replies.map((reply) => {
                                                const nestedReplyKey = `${comment._id}-${reply._id}`;
                                                const isReplyingToReply =
                                                  replyingTo[nestedReplyKey];
                                                return (
                                                  <div
                                                    key={reply._id}
                                                    className="flex items-start space-x-3"
                                                  >
                                                    <Avatar className="w-6 h-6 cursor-pointer hover:opacity-80">
                                                      <AvatarFallback className="bg-green-100 text-green-600 text-xs">
                                                        {reply.user?.username?.charAt(
                                                          0
                                                        ) ||
                                                          reply.username?.charAt(
                                                            0
                                                          ) ||
                                                          "U"}
                                                      </AvatarFallback>
                                                    </Avatar>
                                                    <div className="flex-1">
                                                      <div className="bg-slate-50 rounded-lg p-2">
                                                        <div className="flex items-center justify-between mb-1">
                                                          <div className="flex items-center space-x-2">
                                                            <span className="font-semibold text-xs hover:text-purple-600 cursor-pointer">
                                                              {reply.user
                                                                ?.username ||
                                                                reply.username}
                                                            </span>
                                                            {reply.user_role && (
                                                              <Badge
                                                                className={`text-xs px-1.5 py-0.5 border ${getRoleColor(
                                                                  reply.user_role
                                                                )}`}
                                                              >
                                                                <span className="capitalize text-xs">
                                                                  {
                                                                    reply.user_role
                                                                  }
                                                                </span>
                                                              </Badge>
                                                            )}
                                                          </div>
                                                          {currentUser &&
                                                            (reply.username ===
                                                              currentUser.username ||
                                                              reply.user
                                                                ?.username ===
                                                              currentUser.username) && (
                                                              <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="h-5 w-5 p-0 text-red-500 hover:text-red-600 hover:bg-red-50"
                                                                onClick={() => {
                                                                  setUserPosts(
                                                                    userPosts.map(
                                                                      (p) => {
                                                                        if (
                                                                          p._id ===
                                                                          post._id ||
                                                                          p.id ===
                                                                          post._id
                                                                        ) {
                                                                          return {
                                                                            ...p,
                                                                            comments:
                                                                              (
                                                                                p.comments ||
                                                                                []
                                                                              ).map(
                                                                                (
                                                                                  c
                                                                                ) => {
                                                                                  if (
                                                                                    c._id ===
                                                                                    comment._id
                                                                                  ) {
                                                                                    return {
                                                                                      ...c,
                                                                                      replies:
                                                                                        (
                                                                                          c.replies ||
                                                                                          []
                                                                                        ).filter(
                                                                                          (
                                                                                            r
                                                                                          ) =>
                                                                                            r._id !==
                                                                                            reply._id
                                                                                        ),
                                                                                    };
                                                                                  }
                                                                                  return c;
                                                                                }
                                                                              ),
                                                                          };
                                                                        }
                                                                        return p;
                                                                      }
                                                                    )
                                                                  );
                                                                  toast({
                                                                    title:
                                                                      "Reply deleted",
                                                                    description:
                                                                      "Your reply has been deleted.",
                                                                  });
                                                                }}
                                                              >
                                                                <Trash2 className="h-2.5 w-2.5" />
                                                              </Button>
                                                            )}
                                                        </div>
                                                        <p className="text-xs text-slate-700">
                                                          {reply.text}
                                                        </p>
                                                      </div>
                                                      <div className="flex items-center space-x-3 mt-1 text-xs text-slate-500">
                                                        <button
                                                          className={`hover:text-purple-600 flex items-center space-x-1 ${reply.likes?.includes(
                                                            currentUser?.username
                                                          )
                                                            ? "text-red-500"
                                                            : ""
                                                            }`}
                                                          onClick={() =>
                                                            toggleLike(
                                                              post._id,
                                                              comment._id,
                                                              reply._id
                                                            )
                                                          }
                                                        >
                                                          <Heart
                                                            className={`h-3 w-3 ${reply.likes?.includes(
                                                              currentUser?.username
                                                            )
                                                              ? "fill-current"
                                                              : ""
                                                              }`}
                                                          />
                                                          <span>
                                                            {reply.likes
                                                              ?.length || 0}
                                                          </span>
                                                        </button>
                                                        <button
                                                          className="hover:text-purple-600"
                                                          onClick={() =>
                                                            setReplyingTo(
                                                              (prev) => ({
                                                                ...prev,
                                                                [nestedReplyKey]:
                                                                  !prev[
                                                                  nestedReplyKey
                                                                  ],
                                                              })
                                                            )
                                                          }
                                                        >
                                                          Reply
                                                        </button>
                                                        {reply.created_at && (
                                                          <span>
                                                            {new Date(
                                                              reply.created_at
                                                            ).toLocaleDateString(
                                                              "en-IN",
                                                              {
                                                                day: "numeric",
                                                                month: "short",
                                                                hour: "2-digit",
                                                                minute:
                                                                  "2-digit",
                                                              }
                                                            )}
                                                          </span>
                                                        )}
                                                      </div>

                                                      {isReplyingToReply && (
                                                        <div className="mt-2 ml-4 flex items-center space-x-2">
                                                          <Input
                                                            placeholder="Write a reply..."
                                                            value={
                                                              newReply[
                                                              nestedReplyKey
                                                              ] || ""
                                                            }
                                                            onChange={(e) =>
                                                              setNewReply(
                                                                (prev) => ({
                                                                  ...prev,
                                                                  [nestedReplyKey]:
                                                                    e.target
                                                                      .value,
                                                                })
                                                              )
                                                            }
                                                            className="border-slate-200 text-xs"
                                                            onKeyPress={(e) => {
                                                              if (
                                                                e.key ===
                                                                "Enter"
                                                              ) {
                                                                addReply(
                                                                  post._id,
                                                                  comment._id,
                                                                  reply._id
                                                                );
                                                              }
                                                            }}
                                                          />
                                                          <Button
                                                            size="sm"
                                                            onClick={() =>
                                                              addReply(
                                                                post._id,
                                                                comment._id,
                                                                reply._id
                                                              )
                                                            }
                                                            className="bg-purple-500 hover:bg-purple-600 text-white h-7"
                                                          >
                                                            <Send className="h-3 w-3" />
                                                          </Button>
                                                          <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-7"
                                                            onClick={() => {
                                                              setReplyingTo(
                                                                (prev) => {
                                                                  const updated =
                                                                  {
                                                                    ...prev,
                                                                  };
                                                                  delete updated[
                                                                    nestedReplyKey
                                                                  ];
                                                                  return updated;
                                                                }
                                                              );
                                                              setNewReply(
                                                                (prev) => {
                                                                  const updated =
                                                                  {
                                                                    ...prev,
                                                                  };
                                                                  delete updated[
                                                                    nestedReplyKey
                                                                  ];
                                                                  return updated;
                                                                }
                                                              );
                                                            }}
                                                          >
                                                            Cancel
                                                          </Button>
                                                        </div>
                                                      )}

                                                      {reply.replies &&
                                                        reply.replies.length >
                                                        0 && (
                                                          <div className="mt-2 ml-4 space-y-2 border-l-2 border-slate-200 pl-3">
                                                            {reply.replies.map(
                                                              (nestedReply) => (
                                                                <div
                                                                  key={
                                                                    nestedReply._id
                                                                  }
                                                                  className="flex items-start space-x-2"
                                                                >
                                                                  <Avatar className="w-5 h-5 cursor-pointer hover:opacity-80">
                                                                    <AvatarFallback className="bg-indigo-100 text-indigo-600 text-xs">
                                                                      {nestedReply.user?.username?.charAt(
                                                                        0
                                                                      ) ||
                                                                        nestedReply.username?.charAt(
                                                                          0
                                                                        ) ||
                                                                        "U"}
                                                                    </AvatarFallback>
                                                                  </Avatar>
                                                                  <div className="flex-1">
                                                                    <div className="bg-slate-50 rounded-lg p-2">
                                                                      <div className="flex items-center justify-between mb-1">
                                                                        <div className="flex items-center space-x-1">
                                                                          <span className="font-semibold text-xs hover:text-purple-600 cursor-pointer">
                                                                            {nestedReply
                                                                              .user
                                                                              ?.username ||
                                                                              nestedReply.username}
                                                                          </span>
                                                                        </div>
                                                                        {currentUser &&
                                                                          (nestedReply.username ===
                                                                            currentUser.username ||
                                                                            nestedReply
                                                                              .user
                                                                              ?.username ===
                                                                            currentUser.username) && (
                                                                            <Button
                                                                              variant="ghost"
                                                                              size="sm"
                                                                              className="h-4 w-4 p-0 text-red-500 hover:text-red-600 hover:bg-red-50"
                                                                              onClick={() => {
                                                                                setUserPosts(
                                                                                  userPosts.map(
                                                                                    (
                                                                                      p
                                                                                    ) => {
                                                                                      if (
                                                                                        p._id ===
                                                                                        post._id ||
                                                                                        p.id ===
                                                                                        post._id
                                                                                      ) {
                                                                                        return {
                                                                                          ...p,
                                                                                          comments:
                                                                                            (
                                                                                              p.comments ||
                                                                                              []
                                                                                            ).map(
                                                                                              (
                                                                                                c
                                                                                              ) => {
                                                                                                if (
                                                                                                  c._id ===
                                                                                                  comment._id
                                                                                                ) {
                                                                                                  return {
                                                                                                    ...c,
                                                                                                    replies:
                                                                                                      (
                                                                                                        c.replies ||
                                                                                                        []
                                                                                                      ).map(
                                                                                                        (
                                                                                                          r
                                                                                                        ) => {
                                                                                                          if (
                                                                                                            r._id ===
                                                                                                            reply._id
                                                                                                          ) {
                                                                                                            return {
                                                                                                              ...r,
                                                                                                              replies:
                                                                                                                (
                                                                                                                  r.replies ||
                                                                                                                  []
                                                                                                                ).filter(
                                                                                                                  (
                                                                                                                    nr
                                                                                                                  ) =>
                                                                                                                    nr._id !==
                                                                                                                    nestedReply._id
                                                                                                                ),
                                                                                                            };
                                                                                                          }
                                                                                                          return r;
                                                                                                        }
                                                                                                      ),
                                                                                                  };
                                                                                                }
                                                                                                return c;
                                                                                              }
                                                                                            ),
                                                                                        };
                                                                                      }
                                                                                      return p;
                                                                                    }
                                                                                  )
                                                                                );
                                                                                toast(
                                                                                  {
                                                                                    title:
                                                                                      "Reply deleted",
                                                                                    description:
                                                                                      "Your reply has been deleted.",
                                                                                  }
                                                                                );
                                                                              }}
                                                                            >
                                                                              <Trash2 className="h-2 w-2" />
                                                                            </Button>
                                                                          )}
                                                                      </div>
                                                                      <p className="text-xs text-slate-700">
                                                                        {
                                                                          nestedReply.text
                                                                        }
                                                                      </p>
                                                                    </div>
                                                                    <div className="flex items-center space-x-2 mt-1 text-xs text-slate-500">
                                                                      <button
                                                                        className={`hover:text-purple-600 flex items-center space-x-1 ${nestedReply.likes?.includes(
                                                                          currentUser?.username
                                                                        )
                                                                          ? "text-red-500"
                                                                          : ""
                                                                          }`}
                                                                        onClick={async () => {
                                                                          try {
                                                                            const response =
                                                                              await axios.post(
                                                                                `${API}/posts/${post._id}/comments/${comment._id}/replies/${reply._id}/replies/${nestedReply._id}/like`
                                                                              );
                                                                            setUserPosts(
                                                                              userPosts.map(
                                                                                (
                                                                                  p
                                                                                ) => {
                                                                                  if (
                                                                                    p._id ===
                                                                                    post._id ||
                                                                                    p.id ===
                                                                                    post._id
                                                                                  ) {
                                                                                    return {
                                                                                      ...p,
                                                                                      comments:
                                                                                        (
                                                                                          p.comments ||
                                                                                          []
                                                                                        ).map(
                                                                                          (
                                                                                            c
                                                                                          ) => {
                                                                                            if (
                                                                                              c._id ===
                                                                                              comment._id
                                                                                            ) {
                                                                                              return {
                                                                                                ...c,
                                                                                                replies:
                                                                                                  (
                                                                                                    c.replies ||
                                                                                                    []
                                                                                                  ).map(
                                                                                                    (
                                                                                                      r
                                                                                                    ) => {
                                                                                                      if (
                                                                                                        r._id ===
                                                                                                        reply._id
                                                                                                      ) {
                                                                                                        return {
                                                                                                          ...r,
                                                                                                          replies:
                                                                                                            (
                                                                                                              r.replies ||
                                                                                                              []
                                                                                                            ).map(
                                                                                                              (
                                                                                                                nr
                                                                                                              ) => {
                                                                                                                if (
                                                                                                                  nr._id ===
                                                                                                                  nestedReply._id
                                                                                                                ) {
                                                                                                                  return {
                                                                                                                    ...nr,
                                                                                                                    likes:
                                                                                                                      response
                                                                                                                        .data
                                                                                                                        .likes,
                                                                                                                  };
                                                                                                                }
                                                                                                                return nr;
                                                                                                              }
                                                                                                            ),
                                                                                                        };
                                                                                                      }
                                                                                                      return r;
                                                                                                    }
                                                                                                  ),
                                                                                              };
                                                                                            }
                                                                                            return c;
                                                                                          }
                                                                                        ),
                                                                                    };
                                                                                  }
                                                                                  return p;
                                                                                }
                                                                              )
                                                                            );
                                                                          } catch (error) {
                                                                            console.error(
                                                                              "Error liking nested reply:",
                                                                              error
                                                                            );
                                                                          }
                                                                        }}
                                                                      >
                                                                        <Heart
                                                                          className={`h-2.5 w-2.5 ${nestedReply.likes?.includes(
                                                                            currentUser?.username
                                                                          )
                                                                            ? "fill-current"
                                                                            : ""
                                                                            }`}
                                                                        />
                                                                        <span>
                                                                          {nestedReply
                                                                            .likes
                                                                            ?.length ||
                                                                            0}
                                                                        </span>
                                                                      </button>
                                                                      {nestedReply.created_at && (
                                                                        <span>
                                                                          {new Date(
                                                                            nestedReply.created_at
                                                                          ).toLocaleDateString(
                                                                            "en-IN",
                                                                            {
                                                                              day: "numeric",
                                                                              month:
                                                                                "short",
                                                                              hour: "2-digit",
                                                                              minute:
                                                                                "2-digit",
                                                                            }
                                                                          )}
                                                                        </span>
                                                                      )}
                                                                    </div>
                                                                  </div>
                                                                </div>
                                                              )
                                                            )}
                                                          </div>
                                                        )}
                                                    </div>
                                                  </div>
                                                );
                                              })}
                                            </div>
                                          )}
                                      </div>
                                    </div>
                                  );
                                })
                              ) : (
                                <p className="text-sm text-slate-500 text-center py-4">
                                  No comments yet. Be the first to comment!
                                </p>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="glass-card border-0 shadow-lg">
                <CardContent className="p-12 text-center">
                  <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Trophy className="h-8 w-8 text-slate-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-slate-800 mb-2">
                    No posts yet
                  </h3>
                  <p className="text-slate-600">
                    {isOwnProfile
                      ? "You haven't created any posts yet. Share your sports journey!"
                      : `${profileUser.full_name || profileUser.username
                      } hasn't shared any posts yet.`}
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      <EditProfileModal
        user={profileUser}
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onUpdate={handleProfileUpdate}
      />

      <AddAchievementModal
        isOpen={achievementModal.isOpen}
        onClose={() =>
          setAchievementModal({
            isOpen: false,
            achievement: null,
            saveOnSubmit: false,
            postId: null,
          })
        }
        onSuccess={handleAchievementModalSuccess}
        achievement={achievementModal.achievement}
        saveOnSubmit={achievementModal.saveOnSubmit}
        postId={achievementModal.postId}
      />

      {selectedCertificate && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-auto">
            <div className="sticky top-0 bg-white border-b p-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold">Certificate</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedCertificate(null)}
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
                        : `${API.replace("/api", "")}${selectedCertificate.certificate_url
                        }`
                    }
                    className="w-full h-[70vh] border rounded-lg"
                    title="Certificate PDF"
                  />
                ) : (
                  <img
                    src={
                      selectedCertificate.certificate_url.startsWith("http")
                        ? selectedCertificate.certificate_url
                        : `${API.replace("/api", "")}${selectedCertificate.certificate_url
                        }`
                    }
                    alt="Certificate"
                    className="w-full h-auto rounded-lg"
                  />
                ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default UserProfilePage;
