import React, { useState, useEffect } from "react";
import axios from "axios";
import { useToast } from "../../hooks/use-toast";
import { API } from "../../lib/api";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import ReactDOM from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, X, FileText, Calendar, Trophy, MapPin } from "lucide-react";

const AddAchievementModal = ({
  isOpen,
  onClose,
  onSuccess,
  achievement = null,
  saveOnSubmit = true,
  postId = null,
}) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: achievement?.title || "",
    achievement_date: achievement?.achievement_date
      ? new Date(achievement.achievement_date).toISOString().split("T")[0]
      : "",
    tournament_name: achievement?.tournament_name || "",
    venue: achievement?.venue || "",
  });
  const [certificateFile, setCertificateFile] = useState(null);
  const [certificatePreview, setCertificatePreview] = useState(
    achievement?.certificate_url || null
  );

  // Update form when achievement prop changes
  useEffect(() => {
    if (achievement) {
      setFormData({
        title: achievement.title || "",
        achievement_date: achievement.achievement_date
          ? new Date(achievement.achievement_date).toISOString().split("T")[0]
          : "",
        tournament_name: achievement.tournament_name || "",
        venue: achievement.venue || "",
      });
      setCertificatePreview(achievement.certificate_url || null);
      setCertificateFile(null);
    } else {
      setFormData({
        title: "",
        achievement_date: "",
        tournament_name: "",
        venue: "",
      });
      setCertificatePreview(null);
      setCertificateFile(null);
    }
  }, [achievement]);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Check file type
      if (!file.type.startsWith("image/") && file.type !== "application/pdf") {
        toast({
          title: "Invalid file type",
          description: "Please select an image or PDF file.",
          variant: "destructive",
        });
        return;
      }

      // Check file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please select a file smaller than 10MB.",
          variant: "destructive",
        });
        return;
      }

      setCertificateFile(file);

      // Create preview for images
      if (file.type.startsWith("image/")) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setCertificatePreview(reader.result);
        };
        reader.readAsDataURL(file);
      } else {
        setCertificatePreview(null);
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation
    if (!formData.title.trim()) {
      toast({
        title: "Title required",
        description: "Please enter an achievement title.",
        variant: "destructive",
      });
      return;
    }

    if (!formData.achievement_date) {
      toast({
        title: "Date required",
        description: "Please select an achievement date.",
        variant: "destructive",
      });
      return;
    }

    if (!formData.tournament_name.trim()) {
      toast({
        title: "Tournament name required",
        description: "Please enter the tournament name.",
        variant: "destructive",
      });
      return;
    }

    if (!formData.venue.trim()) {
      toast({
        title: "Venue required",
        description: "Please enter where the tournament was conducted.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const submitData = new FormData();
      submitData.append("title", formData.title);
      submitData.append("achievement_date", formData.achievement_date);
      submitData.append("tournament_name", formData.tournament_name);
      submitData.append("venue", formData.venue);

      if (certificateFile) {
        submitData.append("certificate", certificateFile);
      }

      let response;
      if (achievement && saveOnSubmit) {
        // Update existing achievement
        response = await axios.put(
          `${API}/achievements/${achievement._id}`,
          submitData,
          {
            headers: {
              "Content-Type": "multipart/form-data",
            },
          }
        );
      } else if (saveOnSubmit) {
        // Create new achievement
        response = await axios.post(`${API}/achievements`, submitData, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        });
      }

      toast({
        title: achievement ? "Achievement updated!" : "Achievement added!",
        description: "Your achievement has been saved successfully.",
      });

      // Reset form
      setFormData({
        title: "",
        achievement_date: "",
        tournament_name: "",
        venue: "",
      });
      setCertificateFile(null);
      setCertificatePreview(null);

      // Reset file input
      const fileInput = document.getElementById("certificate-upload");
      if (fileInput) {
        fileInput.value = "";
      }

      // If we saved to server, pass response.data; if not saving (saveOnSubmit=false), pass local object
      if (saveOnSubmit) {
        onSuccess(response.data);
      } else {
        // Build achievement object without _id (created later on post publish)
        const localAchievement = {
          title: formData.title,
          achievement_date: formData.achievement_date,
          tournament_name: formData.tournament_name,
          venue: formData.venue,
          certificate_url: certificatePreview || null,
        };
        onSuccess({ ...localAchievement, certificateFile });
      }
      onClose();
    } catch (error) {
      console.error("Error saving achievement:", error);
      toast({
        title: "Error",
        description:
          error.response?.data?.msg ||
          "Failed to save achievement. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      setFormData({
        title: achievement?.title || "",
        achievement_date: achievement?.achievement_date
          ? new Date(achievement.achievement_date).toISOString().split("T")[0]
          : "",
        tournament_name: achievement?.tournament_name || "",
        venue: achievement?.venue || "",
      });
      setCertificateFile(null);
      setCertificatePreview(achievement?.certificate_url || null);
      onClose();
    }
  };

  if (!isOpen) return null;

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        onClick={handleClose}
      ></div>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-slate-950 border border-slate-800 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl relative z-10"
      >
        <div className="flex items-center justify-between p-6 border-b border-slate-800 bg-slate-900/50">
          <div>
            <h2 className="text-2xl font-bold text-slate-100">
              {achievement
                ? postId && !saveOnSubmit
                  ? "View Achievement"
                  : saveOnSubmit
                  ? "Edit Achievement"
                  : "Add Achievement"
                : "Add Achievement"}
            </h2>
            <p className="text-slate-400 text-sm mt-1">
              {achievement
                ? postId && !saveOnSubmit
                  ? "View achievement details"
                  : saveOnSubmit
                  ? "Update your achievement details"
                  : "Share your achievements with the community"
                : "Share your achievements with the community"}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClose}
            className="text-slate-400 hover:text-white"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="overflow-y-auto p-6 space-y-6 flex-1 custom-scrollbar">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <Label htmlFor="title" className="text-slate-300 font-medium">
                Title{" "}
                {!(postId && !saveOnSubmit) && (
                  <span className="text-emerald-500">*</span>
                )}
              </Label>
              <div className="relative mt-2">
                <Trophy className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  className={`pl-10 bg-slate-900 border-slate-700 text-slate-200 focus:ring-emerald-500/50 ${
                    postId && !saveOnSubmit ? "opacity-70" : ""
                  }`}
                  placeholder="e.g., State Championship Winner"
                  required={!(postId && !saveOnSubmit)}
                  disabled={postId && !saveOnSubmit}
                  readOnly={postId && !saveOnSubmit}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <Label
                  htmlFor="achievement_date"
                  className="text-slate-300 font-medium"
                >
                  Achievement Date{" "}
                  {!(postId && !saveOnSubmit) && (
                    <span className="text-emerald-500">*</span>
                  )}
                </Label>
                <div className="relative mt-2">
                  <Calendar className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                  <Input
                    id="achievement_date"
                    type="date"
                    value={formData.achievement_date}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        achievement_date: e.target.value,
                      })
                    }
                    className={`pl-10 bg-slate-900 border-slate-700 text-slate-200 focus:ring-emerald-500/50 ${
                      postId && !saveOnSubmit ? "opacity-70" : ""
                    }`}
                    required={!(postId && !saveOnSubmit)}
                    disabled={postId && !saveOnSubmit}
                    readOnly={postId && !saveOnSubmit}
                  />
                </div>
              </div>

              <div>
                <Label
                  htmlFor="tournament_name"
                  className="text-slate-300 font-medium"
                >
                  Tournament Name{" "}
                  {!(postId && !saveOnSubmit) && (
                    <span className="text-emerald-500">*</span>
                  )}
                </Label>
                <Input
                  id="tournament_name"
                  value={formData.tournament_name}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      tournament_name: e.target.value,
                    })
                  }
                  className={`mt-2 bg-slate-900 border-slate-700 text-slate-200 focus:ring-emerald-500/50 ${
                    postId && !saveOnSubmit ? "opacity-70" : ""
                  }`}
                  placeholder="e.g., State Basketball Championship"
                  required={!(postId && !saveOnSubmit)}
                  disabled={postId && !saveOnSubmit}
                  readOnly={postId && !saveOnSubmit}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="venue" className="text-slate-300 font-medium">
                Where it was conducted{" "}
                {!(postId && !saveOnSubmit) && (
                  <span className="text-emerald-500">*</span>
                )}
              </Label>
              <div className="relative mt-2">
                <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <Input
                  id="venue"
                  value={formData.venue}
                  onChange={(e) =>
                    setFormData({ ...formData, venue: e.target.value })
                  }
                  className={`pl-10 bg-slate-900 border-slate-700 text-slate-200 focus:ring-emerald-500/50 ${
                    postId && !saveOnSubmit ? "opacity-70" : ""
                  }`}
                  placeholder="e.g., Mumbai, Maharashtra"
                  required={!(postId && !saveOnSubmit)}
                  disabled={postId && !saveOnSubmit}
                  readOnly={postId && !saveOnSubmit}
                />
              </div>
            </div>

            <div>
              <Label
                htmlFor="certificate-upload"
                className="text-slate-300 font-medium"
              >
                Certificate {!(postId && !saveOnSubmit) && "(Optional)"}
              </Label>
              <div className="mt-2 border border-dashed border-slate-700 bg-slate-900/30 rounded-xl p-6 hover:border-emerald-500/50 transition-colors">
                <input
                  type="file"
                  id="certificate-upload"
                  accept="image/*,.pdf"
                  onChange={handleFileChange}
                  className="hidden"
                  disabled={postId && !saveOnSubmit}
                />
                <label
                  htmlFor="certificate-upload"
                  className={`flex flex-col items-center justify-center ${
                    postId && !saveOnSubmit
                      ? "cursor-default"
                      : "cursor-pointer"
                  }`}
                >
                  {certificatePreview ? (
                    <div className="w-full space-y-4">
                      {certificatePreview.startsWith("data:") ? (
                        // New file preview (base64)
                        certificateFile?.type === "application/pdf" ? (
                          <div className="text-center p-6 bg-slate-800 rounded-lg border border-slate-700">
                            <FileText className="h-10 w-10 text-emerald-500 mx-auto mb-2" />
                            <p className="text-sm text-slate-300">
                              PDF Certificate
                            </p>
                            <p className="text-xs text-slate-500 mt-1">
                              {certificateFile?.name || "Certificate.pdf"}
                            </p>
                          </div>
                        ) : (
                          <div className="relative rounded-lg overflow-hidden border border-slate-700">
                            <img
                              src={certificatePreview}
                              alt="Certificate preview"
                              className="w-full max-h-64 object-contain"
                            />
                          </div>
                        )
                      ) : // Existing certificate URL
                      certificatePreview.endsWith(".pdf") ||
                        certificatePreview.includes("pdf") ? (
                        <div className="text-center p-6 bg-slate-800 rounded-lg border border-slate-700">
                          <FileText className="h-10 w-10 text-emerald-500 mx-auto mb-2" />
                          <p className="text-sm text-slate-300">
                            PDF Certificate
                          </p>
                          <p className="text-xs text-slate-500 mt-1">
                            Click to view certificate
                          </p>
                        </div>
                      ) : (
                        <div className="relative rounded-lg overflow-hidden border border-slate-700">
                          <img
                            src={`${API.replace(
                              "/api",
                              ""
                            )}${certificatePreview}`}
                            alt="Certificate preview"
                            className="w-full max-h-64 object-contain"
                          />
                        </div>
                      )}
                      {!(postId && !saveOnSubmit) && (
                        <div className="flex items-center space-x-3">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.preventDefault();
                              setCertificateFile(null);
                              setCertificatePreview(null);
                              const fileInput =
                                document.getElementById("certificate-upload");
                              if (fileInput) {
                                fileInput.value = "";
                              }
                            }}
                            className="flex-1 border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800"
                          >
                            <X className="h-4 w-4 mr-2" />
                            Remove
                          </Button>
                          <label
                            htmlFor="certificate-upload"
                            className="flex-1"
                          >
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="w-full border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800"
                            >
                              <Upload className="h-4 w-4 mr-2" />
                              Change
                            </Button>
                          </label>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center space-y-3">
                      <div className="mx-auto p-4 bg-slate-800 rounded-full w-fit group-hover:bg-slate-800/80 transition-colors">
                        <Upload className="h-6 w-6 text-emerald-500" />
                      </div>
                      <div>
                        <p className="text-slate-300 font-medium text-sm">
                          Click to upload certificate
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          Image or PDF (Max 10MB)
                        </p>
                      </div>
                    </div>
                  )}
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end space-x-3 pt-6 border-t border-slate-800">
              <Button
                type="button"
                variant="ghost"
                onClick={handleClose}
                disabled={loading}
                className="text-slate-400 hover:text-white hover:bg-slate-800"
              >
                {postId && !saveOnSubmit ? "Close" : "Cancel"}
              </Button>
              {!(postId && !saveOnSubmit) && (
                <Button
                  type="submit"
                  disabled={loading}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-500/20"
                >
                  {loading
                    ? "Saving..."
                    : achievement && saveOnSubmit
                    ? "Update Achievement"
                    : "Add Achievement"}
                </Button>
              )}
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
};

export default AddAchievementModal;
