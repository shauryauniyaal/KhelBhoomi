import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../hooks/use-toast";
import { usePosts } from "../../hooks/usePosts";
import { useComments } from "../../hooks/useComments";
import { useMediaUpload } from "../../hooks/useMediaUpload";
import {
  resolveMediaUrl,
  getRoleColor,
  getRoleIcon,
} from "../../utils/feedUtils.jsx";
import AddAchievementModal from "./AddAchievementModal";
import AiAnalysisModal from "./AiAnalysisModal";
import SidebarLeft from "../feed/SidebarLeft";
import SidebarRight from "../feed/SidebarRight";
import Stories from "../feed/Stories";
import CreatePostCard from "../feed/CreatePostCard";
import PostCard from "../feed/PostCard";
import { Avatar, AvatarFallback } from "../ui/avatar";
import { Card, CardContent } from "../ui/card";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Input } from "../ui/input";
import { motion, AnimatePresence } from "framer-motion";
import BackgroundEffect from "../shared/BackgroundEffect";
import {
  Heart,
  MessageCircle,
  Share2,
  MoreHorizontal,
  Send,
  Trash2,
  Trophy,
  Award,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";

const Feed = () => {
  const [newPost, setNewPost] = useState({
    content: "",
    post_type: "text",
    sports_tags: [],
  });
  const [loading, setLoading] = useState(false);
  const [attachedAchievement, setAttachedAchievement] = useState(null);
  const [achievementModal, setAchievementModal] = useState({
    isOpen: false,
    achievement: null,
    saveOnSubmit: true,
    postId: null,
  });
  const [aiAnalysisModal, setAiAnalysisModal] = useState({
    isOpen: false,
    postId: null,
    videoUrl: null,
    grade: null,
  });

  const { user } = useAuth();
  const { toast } = useToast();

  // Custom hooks
  const {
    posts,
    setPosts,
    createPost,
    deletePost,
    toggleLike,
    handleShare,
    updatePostAchievement,
  } = usePosts(toast);

  const {
    comments,
    newComment,
    setNewComment,
    replyingTo,
    setReplyingTo,
    newReply,
    setNewReply,
    toggleComments,
    addComment,
    deleteComment,
    addReply,
    deleteReply,
    toggleLikeComment,
    toggleLikeReply,
  } = useComments(posts, setPosts, toast);

  const mediaHandlers = useMediaUpload();

  const handleImageChangeWrapper = (e) => {
    mediaHandlers.handleImageChange(e);
    setNewPost((prev) => ({ ...prev, post_type: "image" }));
  };

  const handleVideoChangeWrapper = (e) => {
    mediaHandlers.handleVideoChange(e);
    setNewPost((prev) => ({ ...prev, post_type: "video" }));
  };

  const handleCreatePost = async () => {
    if (!newPost.content.trim()) return;
    setLoading(true);

    try {
      await createPost(
        newPost,
        mediaHandlers.imageFile,
        mediaHandlers.videoFile,
        attachedAchievement,
        {
          setImageUploading: mediaHandlers.setImageUploading,
          setVideoUploading: mediaHandlers.setVideoUploading,
        }
      );

      setNewPost({ content: "", post_type: "text", sports_tags: [] });
      setAttachedAchievement(null);
      mediaHandlers.clearMedia();
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  const openAchievementModal = ({
    saveOnSubmit = true,
    achievement = null,
    postId = null,
  }) => {
    setAchievementModal({ isOpen: true, achievement, saveOnSubmit, postId });
  };

  const openAiAnalysisModal = (postId, videoUrl, grade) => {
    setAiAnalysisModal({ isOpen: true, postId, videoUrl, grade });
  };

  const handleAchievementModalSuccess = (ach) => {
    if (achievementModal.postId) {
      updatePostAchievement(achievementModal.postId, ach);
    } else {
      setAttachedAchievement(ach);
    }
    setAchievementModal({
      isOpen: false,
      achievement: null,
      saveOnSubmit: true,
      postId: null,
    });
  };

  return (
    <div className="min-h-screen bg-black pt-28 pb-10 relative overflow-hidden text-slate-200">
      <BackgroundEffect />
      <div className="container mx-auto px-4 relative z-10">
        <AddAchievementModal
          isOpen={achievementModal.isOpen}
          onClose={() =>
            setAchievementModal({
              isOpen: false,
              achievement: null,
              saveOnSubmit: true,
              postId: null,
            })
          }
          onSuccess={handleAchievementModalSuccess}
          achievement={achievementModal.achievement}
          saveOnSubmit={achievementModal.saveOnSubmit}
          postId={achievementModal.postId}
        />

        <AiAnalysisModal
          isOpen={aiAnalysisModal.isOpen}
          onOpenChange={(open) =>
            setAiAnalysisModal({ ...aiAnalysisModal, isOpen: open })
          }
          videoUrl={aiAnalysisModal.videoUrl}
          grade={aiAnalysisModal.grade}
          resolveMediaUrl={resolveMediaUrl}
        />

        {/* Grid Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Left Sidebar */}
          <div className="hidden lg:block col-span-1 h-fit">
            <SidebarLeft user={user} />
          </div>

          {/* Main Feed */}
          <div className="col-span-1 lg:col-span-2 space-y-6">
            <Stories />

            {/* Create Post Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <CreatePostCard
                user={user}
                newPost={newPost}
                setNewPost={setNewPost}
                loading={loading}
                onCreatePost={handleCreatePost}
                imageUploading={mediaHandlers.imageUploading}
                videoUploading={mediaHandlers.videoUploading}
                onImageClick={mediaHandlers.onImageClick}
                onVideoClick={mediaHandlers.onVideoClick}
                imageInputRef={mediaHandlers.imageInputRef}
                videoInputRef={mediaHandlers.videoInputRef}
                handleImageChange={handleImageChangeWrapper}
                handleVideoChange={handleVideoChangeWrapper}
                imagePreview={mediaHandlers.imagePreview}
                videoPreview={mediaHandlers.videoPreview}
                imageFile={mediaHandlers.imageFile}
                videoFile={mediaHandlers.videoFile}
                removeImage={mediaHandlers.removeImage}
                removeVideo={mediaHandlers.removeVideo}
                attachedAchievement={attachedAchievement}
                setAttachedAchievement={setAttachedAchievement}
                onOpenAchievementModal={openAchievementModal}
              />
            </motion.div>

            {/* Posts Feed */}
            <div className="space-y-6">
              <AnimatePresence>
                {posts.map((post, index) => (
                  <motion.div
                    key={post._id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.4, delay: index * 0.1 }}
                  >
                    <PostCard
                      post={post}
                      user={user}
                      onDeletePost={deletePost}
                      onToggleLike={toggleLike}
                      onShare={handleShare}
                      onOpenAchievementModal={openAchievementModal}
                      onOpenAiAnalysisModal={openAiAnalysisModal}
                      isCommentsOpen={comments[post._id]}
                      onToggleComments={toggleComments}
                      newComment={newComment[post._id]}
                      onCommentChange={(postId, value) =>
                        setNewComment((prev) => ({ ...prev, [postId]: value }))
                      }
                      onAddComment={addComment}
                      onDeleteComment={deleteComment}
                      onToggleLikeComment={toggleLikeComment}
                      onToggleLikeReply={toggleLikeReply}
                      onDeleteReply={deleteReply}
                      replyingTo={replyingTo}
                      setReplyingTo={setReplyingTo}
                      newReply={newReply}
                      setNewReply={setNewReply}
                      onAddReply={addReply}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>

          {/* Right Sidebar */}
          <div className="hidden lg:block col-span-1 h-fit">
            <SidebarRight />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Feed;
