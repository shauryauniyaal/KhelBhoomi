import React, { useState, useEffect } from "react";
import ReactDOM from "react-dom"; // <--- IMPORANT: This is required
import axios from "axios";
import { API } from "../../lib/api";
import { Button } from "../ui/button";
import { Label } from "../ui/label";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { Badge } from "../ui/badge";
import { Trophy, Upload, Image as ImageIcon } from "lucide-react";
import { useToast } from "../../hooks/use-toast";
import { motion } from "framer-motion";

const EditProfileModal = ({ user, isOpen, onClose, onUpdate }) => {
  const [formData, setFormData] = useState({
    full_name: user?.full_name || "",
    bio: user?.bio || "",
    avatar: user?.avatar || user?.profile_image || "",
    location: user?.location || "",
    sports_interests: user?.sports_interests || [],
    stats: user?.stats || {},
  });
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (user) {
      setFormData({
        full_name: user.full_name || "",
        bio: user.bio || "",
        avatar: user.avatar || user.profile_image || "",
        location: user.location || "",
        sports_interests: user.sports_interests || [],
        stats: user.stats || {},
      });
    }
  }, [user]);

  const handleStatChange = (key, value) => {
    setFormData({
      ...formData,
      stats: {
        ...formData.stats,
        [key]: value,
      },
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await axios.put(`${API}/users/me`, formData);
      onUpdate(response.data);
      toast({
        title: "Profile Updated!",
        description: "Your profile has been successfully updated.",
      });
      onClose();
    } catch (error) {
      toast({
        title: "Error",
        description: error.response?.data?.detail || "Failed to update profile",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const addSportsInterest = (sport) => {
    if (!formData.sports_interests.includes(sport)) {
      setFormData({
        ...formData,
        sports_interests: [...formData.sports_interests, sport],
      });
    }
  };
  const removeSportsInterest = (sport) => {
    setFormData({
      ...formData,
      sports_interests: formData.sports_interests.filter((s) => s !== sport),
    });
  };

  const popularSports = [
    "Cricket",
    "Basketball",
    "Football",
    "Tennis",
    "Badminton",
    "Swimming",
    "Hockey",
    "Track & Field",
  ];

  if (!isOpen) return null;

  // --- THE FIX IS HERE ---
  // We wrap the entire return JSX in ReactDOM.createPortal(..., document.body)
  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        onClick={onClose}
      ></div>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative w-full max-w-2xl bg-slate-950 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden max-h-[calc(100vh-2rem)] flex flex-col"
      >
        <div className="flex items-center justify-between p-6 border-b border-slate-800 bg-slate-900/50">
          <div>
            <h2 className="text-2xl font-bold text-slate-100">Edit Profile</h2>
            <p className="text-slate-400 text-sm">
              Update your public information
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="text-slate-400 hover:text-white"
          >
            ✕
          </Button>
        </div>

        <div className="overflow-y-auto p-6 space-y-6 flex-1 custom-scrollbar">
          <form
            id="edit-profile-form"
            onSubmit={handleSubmit}
            className="space-y-6"
          >
            {/* Avatar Section */}
            <div className="flex flex-col items-center gap-4 py-4 bg-slate-900/30 rounded-xl border border-dashed border-slate-800">
              <div className="relative group">
                <div className="h-24 w-24 rounded-full overflow-hidden border-2 border-slate-700 bg-slate-800">
                  {formData.avatar ? (
                    <img
                      src={formData.avatar}
                      alt="Avatar"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-slate-500">
                      <ImageIcon className="h-8 w-8" />
                    </div>
                  )}
                </div>
                {/* Mock Upload Overlay */}
                <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                  <Upload className="h-6 w-6 text-white" />
                </div>
              </div>
              <div className="w-full max-w-sm">
                <Label
                  htmlFor="avatar"
                  className="text-slate-400 text-xs mb-1 block text-center"
                >
                  Profile Image URL
                </Label>
                <Input
                  id="avatar"
                  type="url"
                  value={formData.avatar}
                  onChange={(e) =>
                    setFormData({ ...formData, avatar: e.target.value })
                  }
                  className="bg-slate-900 border-slate-700 text-slate-200 text-center h-8 text-sm focus:ring-emerald-500/50"
                  placeholder="https://..."
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="full_name" className="text-slate-300">
                  Full Name
                </Label>
                <Input
                  id="full_name"
                  value={formData.full_name}
                  onChange={(e) =>
                    setFormData({ ...formData, full_name: e.target.value })
                  }
                  className="bg-slate-900 border-slate-700 text-slate-200 focus:ring-emerald-500/50"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="location" className="text-slate-300">
                  Location
                </Label>
                <Input
                  id="location"
                  value={formData.location}
                  onChange={(e) =>
                    setFormData({ ...formData, location: e.target.value })
                  }
                  className="bg-slate-900 border-slate-700 text-slate-200 focus:ring-emerald-500/50"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="bio" className="text-slate-300">
                Bio
              </Label>
              <Textarea
                id="bio"
                value={formData.bio}
                onChange={(e) =>
                  setFormData({ ...formData, bio: e.target.value })
                }
                className="bg-slate-900 border-slate-700 text-slate-200 focus:ring-emerald-500/50 min-h-[100px]"
                placeholder="Tell us about yourself..."
              />
            </div>

            {user?.role === "athlete" && (
              <div className="space-y-4 border-t border-slate-800 pt-4">
                <h3 className="font-semibold text-emerald-400 flex items-center gap-2">
                  <Trophy className="h-4 w-4" /> Athlete Stats
                </h3>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <Label className="text-xs text-slate-500">
                      Shooting (%)
                    </Label>
                    <Input
                      value={formData.stats?.shooting_accuracy || ""}
                      onChange={(e) =>
                        handleStatChange("shooting_accuracy", e.target.value)
                      }
                      className="bg-slate-900 border-slate-700 text-slate-200 text-center focus:ring-emerald-500/50"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-slate-500">Speed (%)</Label>
                    <Input
                      value={formData.stats?.speed_agility || ""}
                      onChange={(e) =>
                        handleStatChange("speed_agility", e.target.value)
                      }
                      className="bg-slate-900 border-slate-700 text-slate-200 text-center focus:ring-emerald-500/50"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-slate-500">
                      Team Work (%)
                    </Label>
                    <Input
                      value={formData.stats?.team_work || ""}
                      onChange={(e) =>
                        handleStatChange("team_work", e.target.value)
                      }
                      className="bg-slate-900 border-slate-700 text-slate-200 text-center focus:ring-emerald-500/50"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-3">
              <Label className="text-slate-300">Sports Interests</Label>
              <div className="flex flex-wrap gap-2">
                {formData.sports_interests.map((sport) => (
                  <Badge
                    key={sport}
                    className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30 cursor-pointer"
                    onClick={() => removeSportsInterest(sport)}
                  >
                    {sport} ✕
                  </Badge>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {popularSports
                  .filter(
                    (sport) => !formData.sports_interests.includes(sport)
                  )
                  .map((sport) => (
                    <Badge
                      key={sport}
                      variant="outline"
                      className="cursor-pointer border-slate-700 text-slate-400 hover:bg-slate-800 hover:text-white"
                      onClick={() => addSportsInterest(sport)}
                    >
                      + {sport}
                    </Badge>
                  ))}
              </div>
            </div>
          </form>
        </div>

        <div className="p-4 border-t border-slate-800 bg-slate-900/50 flex justify-end gap-3">
          <Button
            variant="ghost"
            onClick={onClose}
            className="text-slate-400 hover:text-white hover:bg-slate-800"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="edit-profile-form"
            disabled={loading}
            className="bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/20"
          >
            {loading ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </motion.div>
    </div>,
    document.body // <--- ATTACHES MODAL TO BODY
  );
};

export default EditProfileModal;