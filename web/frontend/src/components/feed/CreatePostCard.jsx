import React from "react";
import { Avatar, AvatarFallback } from "../ui/avatar";
import { Card, CardContent } from "../ui/card";
import { Textarea } from "../ui/textarea";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "../ui/command";
import { Camera, Video, Award, Hash, Check } from "lucide-react";
import { SPORTS_LIST } from "../../constants/sports";
import { resolveMediaUrl } from "../../utils/feedUtils.jsx";

const CreatePostCard = ({
  user,
  newPost,
  setNewPost,
  loading,
  onCreatePost,
  imageUploading,
  videoUploading,
  onImageClick,
  onVideoClick,
  imageInputRef,
  videoInputRef,
  handleImageChange,
  handleVideoChange,
  imagePreview,
  videoPreview,
  imageFile,
  videoFile,
  removeImage,
  removeVideo,
  attachedAchievement,
  setAttachedAchievement,
  onOpenAchievementModal,
}) => {
  return (
    <Card className="bg-black/40 backdrop-blur-md border border-emerald-500/20 shadow-lg">
      <CardContent className="p-6">
        <div className="flex items-start space-x-4">
          <Avatar className="w-12 h-12 ring-2 ring-emerald-500/50">
            {user?.profile_image || user?.avatar ? (
              <img
                src={user.profile_image ? user.profile_image : user.avatar}
                alt="Profile"
                className="w-full h-full object-cover"
              />
            ) : (
              <AvatarFallback className="bg-emerald-950 text-emerald-400 text-xl font-bold">
                {user?.full_name?.charAt(0) || user?.username?.charAt(0)}
              </AvatarFallback>
            )}
          </Avatar>
          <div className="flex-1 space-y-4">
            <Textarea
              placeholder={`What's happening in sports, ${
                user?.full_name?.split(" ")[0] || user?.username
              }?`}
              value={newPost.content}
              onChange={(e) =>
                setNewPost({ ...newPost, content: e.target.value })
              }
              className="border-0 resize-none focus:ring-0 text-lg placeholder:text-slate-500 min-h-[100px] bg-transparent text-slate-200"
              rows={4}
            />
            {newPost.sports_tags && newPost.sports_tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {newPost.sports_tags.map((tag) => (
                  <Badge
                    key={tag}
                    variant="secondary"
                    className="bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 cursor-pointer border border-emerald-500/20"
                    onClick={() =>
                      setNewPost((prev) => ({
                        ...prev,
                        sports_tags: prev.sports_tags.filter((t) => t !== tag),
                      }))
                    }
                  >
                    #{tag} <span className="ml-1 text-emerald-400">×</span>
                  </Badge>
                ))}
              </div>
            )}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onImageClick}
                  disabled={imageUploading}
                  className="text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10"
                >
                  <Camera className="h-4 w-4 mr-1" />
                  {imageUploading ? "Uploading..." : "Photo"}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onVideoClick}
                  disabled={videoUploading}
                  className="text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10"
                >
                  <Video className="h-4 w-4 mr-1" />
                  {videoUploading ? "Uploading..." : "Video"}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10"
                  onClick={() =>
                    onOpenAchievementModal({
                      saveOnSubmit: false,
                      achievement: attachedAchievement,
                      postId: null,
                    })
                  }
                >
                  <Award className="h-4 w-4 mr-1" />
                  Achievement
                </Button>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className={`text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10 ${
                        newPost.sports_tags && newPost.sports_tags.length > 0
                          ? "ring-2 ring-emerald-500/50 bg-emerald-500/10"
                          : ""
                      }`}
                    >
                      <Hash className="h-4 w-4 mr-1" />
                      Tags
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="p-0 w-[200px]" align="start">
                    <Command>
                      <CommandInput placeholder="Select sports..." />
                      <CommandList>
                        <CommandEmpty>No sport found.</CommandEmpty>
                        <CommandGroup>
                          {SPORTS_LIST.map((sport) => (
                            <CommandItem
                              key={sport}
                              value={sport}
                              onSelect={() => {
                                setNewPost((prev) => {
                                  const currentTags = prev.sports_tags || [];
                                  const isSelected =
                                    currentTags.includes(sport);
                                  return {
                                    ...prev,
                                    sports_tags: isSelected
                                      ? currentTags.filter((t) => t !== sport)
                                      : [...currentTags, sport],
                                  };
                                });
                              }}
                            >
                              <Check
                                className={`mr-2 h-4 w-4 ${
                                  newPost.sports_tags &&
                                  newPost.sports_tags.includes(sport)
                                    ? "opacity-100"
                                    : "opacity-0"
                                }`}
                              />
                              {sport}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
              <Button
                onClick={onCreatePost}
                disabled={loading || !newPost.content.trim()}
                className="bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white rounded-xl px-8 shadow-lg shadow-emerald-500/20"
              >
                {loading ? "Posting..." : "Post"}
              </Button>
            </div>
          </div>
        </div>

        {/* Hidden file inputs */}
        <input
          type="file"
          accept="image/*"
          ref={imageInputRef}
          onChange={handleImageChange}
          className="hidden"
        />
        <input
          type="file"
          accept="video/*"
          ref={videoInputRef}
          onChange={handleVideoChange}
          className="hidden"
        />

        {/* Image Preview */}
        {(imagePreview || newPost.image_url || imageFile) && (
          <div className="mb-4 mt-2 rounded-xl overflow-hidden">
            <img
              src={imagePreview || resolveMediaUrl(newPost.image_url)}
              alt="Preview"
              className="w-full h-auto max-h-96 object-cover"
            />
            <div className="flex justify-end space-x-2 mt-2 p-2">
              <Button size="sm" variant="outline" onClick={onImageClick}>
                Change
              </Button>
              <Button size="sm" variant="ghost" onClick={removeImage}>
                Remove
              </Button>
            </div>
          </div>
        )}

        {/* Video Preview */}
        {(videoPreview || newPost.video_url || videoFile) && (
          <div className="mb-4 rounded-xl overflow-hidden mt-4">
            <div className="bg-slate-900">
              <video
                src={videoPreview || resolveMediaUrl(newPost.video_url)}
                controls
                className="w-full h-auto max-h-96"
              />
            </div>
            <div className="flex justify-end space-x-2 mt-2 p-2">
              <Button size="sm" variant="outline" onClick={onVideoClick}>
                Change
              </Button>
              <Button size="sm" variant="ghost" onClick={removeVideo}>
                Remove
              </Button>
            </div>
          </div>
        )}

        {/* Achievement Preview */}
        {attachedAchievement && (
          <div className="p-4 border-t border-border">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Award className="h-4 w-4 text-chart-3" />
                <div>
                  <div className="text-sm font-semibold">
                    {attachedAchievement.title}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {attachedAchievement.tournament_name} •{" "}
                    {new Date(
                      attachedAchievement.achievement_date
                    ).toLocaleDateString()}
                  </div>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    onOpenAchievementModal({
                      saveOnSubmit: false,
                      achievement: attachedAchievement,
                      postId: null,
                    })
                  }
                >
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setAttachedAchievement(null)}
                >
                  Remove
                </Button>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default CreatePostCard;
