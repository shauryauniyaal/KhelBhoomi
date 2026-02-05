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
import { Upload, Video, Trophy, ArrowLeft, CheckCircle2, RotateCw } from "lucide-react";
import { motion } from "framer-motion";

const AthleteVideoUpload = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [selectedSport, setSelectedSport] = useState("");
  const [videoFile, setVideoFile] = useState(null);
  const availableSports = useMemo(() => {
    if (!Array.isArray(user?.sports)) return [];
    console.log(user.sports);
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
  const [videoPreview, setVideoPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploaded, setUploaded] = useState(false);

  // Check if user is an athlete
  if (user?.role !== "athlete") {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Card className="max-w-md w-full bg-slate-900 border-slate-800">
          <CardContent className="p-6 text-center">
            <p className="text-slate-400 mb-4">
              This page is only available for athletes.
            </p>
            <Button onClick={() => navigate("/feed")} variant="outline" className="border-emerald-500 text-emerald-400 hover:bg-emerald-500/10">Go to Dashboard</Button>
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
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("video", videoFile);
      formData.append("sport", selectedSport);
      formData.append("content", `Video showcase for ${selectedSport}`);
      const response = await axios.post(
        `${API}/athlete/upload-video`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );
      toast({
        title: "Video uploaded!",
        description:
          "Your video has been uploaded successfully and posted to your feed.",
      });
      setUploaded(true);
      setVideoFile(null);
      setVideoPreview(null);
      setSelectedSport("");
      const fileInput = document.getElementById("video-upload");
      if (fileInput) {
        fileInput.value = "";
      }
      setTimeout(() => {
        navigate("/feed");
      }, 2000);
    } catch (error) {
      console.error("Error uploading video:", error);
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
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-black via-slate-950 to-emerald-950/20 text-slate-200">
      <div className="container mx-auto pt-28 pb-12 px-4 max-w-4xl space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button
              variant="ghost"
              onClick={() => navigate("/feed")}
              className="text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Feed
            </Button>
          </div>
        </div>

        {/* Main Card */}
        <Card className="bg-black/40 backdrop-blur-md border border-emerald-500/20 shadow-2xl overflow-hidden relative">
          {/* Glow Effect */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-[80px] -z-10"></div>

          <CardHeader>
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-gradient-to-r from-emerald-600 to-green-600 rounded-xl shadow-lg shadow-emerald-500/20">
                <Video className="h-6 w-6 text-white" />
              </div>
              <div>
                <CardTitle className="text-2xl text-white">Upload Sports Video</CardTitle>
                <CardDescription className="text-slate-400">
                  Showcase your skills by uploading a video of your sport
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Sport Selection */}
            <div className="space-y-2">
              <Label
                htmlFor="sport"
                className="text-slate-200 font-semibold text-base"
              >
                Select Sport <span className="text-red-500">*</span>
              </Label>
              <Select
                value={selectedSport}
                onValueChange={setSelectedSport}
                disabled={!hasUserSports}
              >
                <SelectTrigger id="sport" className="w-full bg-slate-900 border-slate-800 text-slate-200 focus:ring-emerald-500/50">
                  <SelectValue
                    placeholder={
                      hasUserSports
                        ? "Choose a sport"
                        : "Add sports in your profile to continue"
                    }
                  />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
                  {availableSports.map((sport) => (
                    <SelectItem key={sport} value={sport} className="focus:bg-slate-800 focus:text-white">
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
                    className="text-emerald-400 underline hover:text-emerald-300"
                    onClick={() => navigate("/dashboard?tab=profile")}
                  >
                    your profile dashboard
                  </button>{" "}
                  and return here to upload.
                </p>
              )}
            </div>

            {/* Video Upload Zone with Screw Animation */}
            <div className="space-y-2">
              <Label
                htmlFor="video-upload"
                className="text-slate-200 font-semibold text-base"
              >
                Upload Video <span className="text-red-500">*</span>
              </Label>
              <motion.div
                whileHover="hover"
                initial="initial"
                className="border-2 border-dashed border-slate-700 rounded-xl p-8 hover:border-emerald-500/50 transition-colors bg-slate-900/30 group cursor-pointer relative overflow-hidden"
              >
                {/* Inner Glow */}
                <div className="absolute inset-0 bg-emerald-500/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>

                <input
                  type="file"
                  id="video-upload"
                  accept="video/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <label
                  htmlFor="video-upload"
                  className="flex flex-col items-center justify-center cursor-pointer relative z-10"
                >
                  {videoPreview ? (
                    <div className="w-full space-y-4">
                      <video
                        src={videoPreview}
                        controls
                        className="w-full max-h-96 rounded-lg border border-slate-700 shadow-xl"
                      />
                      <p className="text-sm text-slate-400 text-center">
                        {videoFile?.name}
                      </p>
                      <Button
                        variant="outline"
                        onClick={(e) => {
                          e.preventDefault();
                          setVideoFile(null);
                          setVideoPreview(null);
                          const fileInput = document.getElementById("video-upload");
                          if (fileInput) fileInput.value = "";
                        }}
                        className="w-full border-slate-700 text-slate-300 hover:bg-slate-800 bg-transparent"
                      >
                        Change Video
                      </Button>
                    </div>
                  ) : (
                    <div className="text-center space-y-4 py-8">
                      <motion.div
                        variants={{
                          initial: { rotate: 0 },
                          hover: { rotate: 180, scale: 1.1 }
                        }}
                        transition={{ type: "spring", stiffness: 200, damping: 10 }}
                        className="mx-auto p-4 bg-slate-800 rounded-full w-fit group-hover:bg-emerald-900/50 transition-colors"
                      >
                        <Upload className="h-8 w-8 text-emerald-500" />
                      </motion.div>
                      <div>
                        <p className="text-slate-200 font-medium text-lg">
                          Click to upload or drag and drop
                        </p>
                        <p className="text-sm text-slate-500 mt-1">
                          MP4, AVI, MOV, or other video formats (Max 100MB)
                        </p>
                      </div>
                    </div>
                  )}
                </label>
              </motion.div>
            </div>

            {/* Upload Button */}
            <div className="flex items-center justify-end space-x-4 pt-4 border-t border-slate-800">
              {uploaded && (
                <div className="flex items-center space-x-2 text-emerald-500">
                  <CheckCircle2 className="h-5 w-5" />
                  <span className="text-sm font-medium">
                    Video uploaded successfully!
                  </span>
                </div>
              )}
              <Button
                onClick={handleUpload}
                disabled={!selectedSport || !videoFile || uploading}
                className="bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white px-8 shadow-lg shadow-emerald-500/20"
              >
                {uploading ? (
                  <>
                    <RotateCw className="h-4 w-4 mr-2 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4 mr-2" />
                    Upload Video
                  </>
                )}
              </Button>
            </div>

            {/* Info Section */}
            <div className="mt-8 p-4 bg-blue-900/20 rounded-lg border border-blue-800/50">
              <div className="flex items-start space-x-3">
                <Trophy className="h-5 w-5 text-blue-400 mt-0.5" />
                <div className="flex-1">
                  <h4 className="font-semibold text-blue-300 mb-1">
                    Tips for a great video
                  </h4>
                  <ul className="text-sm text-blue-200/70 space-y-1 list-disc list-inside">
                    <li>Record in good lighting conditions</li>
                    <li>Keep the video focused on your performance</li>
                    <li>Showcase your best skills and techniques</li>
                    <li>Keep videos under 5 minutes for best engagement</li>
                  </ul>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AthleteVideoUpload;
