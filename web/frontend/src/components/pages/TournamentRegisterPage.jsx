import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../hooks/use-toast";
import { API } from "../../lib/api";

import { Button } from "../ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "../ui/card";
import { Label } from "../ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Textarea } from "../ui/textarea";
import { Upload, Video, ArrowLeft, CheckCircle2, Trophy } from "lucide-react";

const TournamentRegisterPage = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [selectedSport, setSelectedSport] = useState("");
  const [videoFile, setVideoFile] = useState(null);
  const [videoPreview, setVideoPreview] = useState(null);
  const [content, setContent] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploaded, setUploaded] = useState(false);

  const availableSports = useMemo(() => {
    if (!Array.isArray(user?.sports)) return [];
    return user.sports
      .map((sport) => (typeof sport === "string" ? sport.trim() : ""))
      .filter((sport) => sport.length > 0);
  }, [user?.sports]);

  const hasUserSports = availableSports.length > 0;

  useEffect(() => {
    if (availableSports.length === 0) {
      setSelectedSport("");
      return;
    }
    if (!availableSports.includes(selectedSport)) {
      setSelectedSport(availableSports[0]);
    }
  }, [availableSports, selectedSport]);

  // Only athletes should be here
  if (user?.role !== "athlete") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-indigo-50 to-violet-100 flex items-center justify-center">
        <Card className="max-w-md w-full">
          <CardContent className="p-6 text-center">
            <p className="text-slate-600 mb-4">
              Tournament registration is only available for athletes.
            </p>
            <Button onClick={() => navigate("/feed")}>Go to Feed</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith("video/")) {
        toast({
          title: "Invalid file type",
          description: "Please select a video file.",
          variant: "destructive",
        });
        return;
      }

      if (file.size > 100 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please select a video file smaller than 100MB.",
          variant: "destructive",
        });
        return;
      }

      setVideoFile(file);
      setUploaded(false);

      const reader = new FileReader();
      reader.onloadend = () => {
        setVideoPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedSport) {
      toast({
        title: "Sport required",
        description: hasUserSports
          ? "Please select one of your registered sports."
          : "Add your sport to your profile first before uploading.",
        variant: "destructive",
      });
      return;
    }

    if (!videoFile) {
      toast({
        title: "Video required",
        description: "Please select a video file to upload.",
        variant: "destructive",
      });
      return;
    }

    if (!content.trim()) {
      toast({
        title: "Description required",
        description: "Please add a short description of your performance.",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("video", videoFile);
      formData.append("sport", selectedSport);
      formData.append("content", content.trim());
      formData.append("is_tournament_entry", true);

      await axios.post(`${API}/athlete/upload-video`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      toast({
        title: "Tournament entry submitted!",
        description:
          "Your video has been uploaded and posted. It will be used for this month’s tournament review.",
      });

      setUploaded(true);
      setVideoFile(null);
      setVideoPreview(null);
      setContent("");
      setSelectedSport("");

      const fileInput = document.getElementById("tournament-video-upload");
      if (fileInput) {
        fileInput.value = "";
      }

      setTimeout(() => {
        navigate("/tournaments");
      }, 2000);
    } catch (error) {
      console.error("Error uploading tournament video:", error);
      toast({
        title: "Upload failed",
        description:
          error.response?.data?.msg ||
          "Failed to upload video. Please try again.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-indigo-50 to-violet-100">
      <div className="absolute inset-0 bg-grid-pattern opacity-10"></div>

      <div className="relative z-10 max-w-4xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button
              variant="ghost"
              onClick={() => navigate("/tournaments")}
              className="text-slate-600"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Tournaments
            </Button>
          </div>
        </div>

        {/* Main Card */}
        <Card className="glass-card border-0 shadow-lg">
          <CardHeader>
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-xl">
                <Video className="h-6 w-6 text-white" />
              </div>
              <div>
                <CardTitle className="text-2xl">
                  Register for this month&apos;s tournament
                </CardTitle>
                <CardDescription className="flex items-center space-x-2">
                  <Trophy className="h-4 w-4 text-yellow-500" />
                  <span>
                    Upload a performance video for one of your sports. Your
                    entry will be used for grading and leaderboard later.
                  </span>
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Sport Selection */}
            <div className="space-y-2">
              <Label
                htmlFor="sport"
                className="text-slate-700 font-semibold text-base"
              >
                Select Sport <span className="text-red-500">*</span>
              </Label>
              <Select
                value={selectedSport}
                onValueChange={setSelectedSport}
                disabled={!hasUserSports}
              >
                <SelectTrigger id="sport" className="w-full">
                  <SelectValue
                    placeholder={
                      hasUserSports
                        ? "Choose a sport"
                        : "Add sports in your profile to continue"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {availableSports.map((sport) => (
                    <SelectItem key={sport} value={sport}>
                      {sport}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!hasUserSports && (
                <p className="text-xs text-slate-500">
                  No sports found for your account. Add sport tags via{" "}
                  <button
                    type="button"
                    className="text-purple-600 underline"
                    onClick={() => navigate("/dashboard?tab=profile")}
                  >
                    your profile dashboard
                  </button>{" "}
                  and return here to register.
                </p>
              )}
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label
                htmlFor="tournament-description"
                className="text-slate-700 font-semibold text-base"
              >
                Performance description <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="tournament-description"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Describe what you are showcasing in this video (e.g., drills, match highlights, specific skills)..."
                className="min-h-[120px]"
              />
            </div>

            {/* Video Upload */}
            <div className="space-y-2">
              <Label
                htmlFor="tournament-video-upload"
                className="text-slate-700 font-semibold text-base"
              >
                Upload Video <span className="text-red-500">*</span>
              </Label>
              <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 hover:border-purple-400 transition-colors">
                <input
                  type="file"
                  id="tournament-video-upload"
                  accept="video/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <label
                  htmlFor="tournament-video-upload"
                  className="flex flex-col items-center justify-center cursor-pointer"
                >
                  {videoPreview ? (
                    <div className="w-full space-y-4">
                      <video
                        src={videoPreview}
                        controls
                        className="w-full max-h-96 rounded-lg"
                      />
                      <p className="text-sm text-slate-600 text-center">
                        {videoFile?.name}
                      </p>
                      <Button
                        variant="outline"
                        onClick={(e) => {
                          e.preventDefault();
                          setVideoFile(null);
                          setVideoPreview(null);
                          const fileInput = document.getElementById(
                            "tournament-video-upload"
                          );
                          if (fileInput) {
                            fileInput.value = "";
                          }
                        }}
                        className="w-full"
                      >
                        Change Video
                      </Button>
                    </div>
                  ) : (
                    <div className="text-center space-y-4">
                      <div className="mx-auto p-4 bg-purple-100 rounded-full w-fit">
                        <Upload className="h-8 w-8 text-purple-600" />
                      </div>
                      <div>
                        <p className="text-slate-700 font-medium">
                          Click to upload or drag and drop
                        </p>
                        <p className="text-sm text-slate-500 mt-1">
                          MP4, AVI, MOV, or other video formats (Max 100MB)
                        </p>
                      </div>
                    </div>
                  )}
                </label>
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex items-center justify-end space-x-4">
              {uploaded && (
                <div className="flex items-center space-x-2 text-green-600">
                  <CheckCircle2 className="h-5 w-5" />
                  <span className="text-sm font-medium">
                    Tournament entry submitted!
                  </span>
                </div>
              )}
              <Button
                onClick={handleUpload}
                disabled={!selectedSport || !videoFile || uploading}
                className="bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-600 hover:to-indigo-600 text-white px-8"
              >
                {uploading ? (
                  <>
                    <Upload className="h-4 w-4 mr-2 animate-pulse" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4 mr-2" />
                    Submit Tournament Entry
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default TournamentRegisterPage;
