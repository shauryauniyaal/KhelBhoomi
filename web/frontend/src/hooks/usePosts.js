import { useState, useEffect } from "react";
import axios from "axios";
import { API } from "../lib/api";

export const usePosts = (toast) => {
  const [posts, setPosts] = useState([]);

  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    try {
      const response = await axios.get(`${API}/posts`);
      setPosts(response.data);
    } catch (error) {
      console.error("Error fetching posts:", error);
    }
  };

  const createPost = async (postData, imageFile, videoFile, attachedAchievement, { setImageUploading, setVideoUploading }) => {
    try {
      let sendPost = { ...postData };

      // Handle Image Upload
      if (imageFile) {
        setImageUploading(true);
        try {
          const form = new FormData();
          form.append("image", imageFile);
          const resp = await axios.post(`${API}/uploads/image`, form, {
            headers: { "Content-Type": "multipart/form-data" },
          });
          sendPost.image_url = resp.data.image_url;
        } catch {
          toast({
            title: "Image upload failed",
            description: "Unable to upload image",
            variant: "destructive",
          });
          throw new Error("Image upload failed");
        } finally {
          setImageUploading(false);
        }
      }

      // Handle Video Upload
      if (videoFile) {
        setVideoUploading(true);
        try {
          const form = new FormData();
          form.append("video", videoFile);
          const resp = await axios.post(`${API}/uploads/video`, form, {
            headers: { "Content-Type": "multipart/form-data" },
          });
          sendPost.video_url = resp.data.video_url;
        } catch {
          toast({
            title: "Video upload failed",
            description: "Unable to upload video",
            variant: "destructive",
          });
          throw new Error("Video upload failed");
        } finally {
          setVideoUploading(false);
        }
      }

      // Achievement Logic
      if (attachedAchievement && !attachedAchievement._id) {
        const achievementForm = new FormData();
        achievementForm.append("title", attachedAchievement.title);
        achievementForm.append(
          "achievement_date",
          attachedAchievement.achievement_date
        );
        achievementForm.append(
          "tournament_name",
          attachedAchievement.tournament_name
        );
        achievementForm.append("venue", attachedAchievement.venue);
        if (attachedAchievement.certificateFile) {
          achievementForm.append(
            "certificate",
            attachedAchievement.certificateFile
          );
        }
        const achResp = await axios.post(
          `${API}/achievements`,
          achievementForm,
          {
            headers: { "Content-Type": "multipart/form-data" },
          }
        );
        sendPost.achievement = achResp.data._id;
      } else if (attachedAchievement) {
        sendPost.achievement = attachedAchievement._id;
      }

      const response = await axios.post(`${API}/posts`, sendPost);
      setPosts([response.data, ...posts]);

      toast({
        title: "Post created!",
        description: "Your post has been shared with the community.",
      });

      return response.data;
    } catch (error) {
      toast({
        title: "Error: " + `${error}`,
        description: "Failed to create post",
        variant: "destructive",
      });
      throw error;
    }
  };

  const deletePost = async (postId) => {
    try {
      await axios.delete(`${API}/posts/${postId}`);
      setPosts(
        posts.filter((post) => {
          const postIdToCheck = post._id || post.id;
          return postIdToCheck !== postId;
        })
      );
      toast({ title: "Post deleted", description: "Successfully deleted." });
    } catch {
      toast({
        title: "Error",
        description: "Failed to delete post",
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

      setPosts(
        posts.map((post) => {
          if (post._id === postId || post.id === postId) {
            if (replyId) {
              const updatedComments = (post.comments || []).map((comment) => {
                if (comment._id === commentId) {
                  const updatedReplies = (comment.replies || []).map(
                    (reply) => {
                      if (reply._id === replyId) {
                        return { ...reply, likes: response.data.likes };
                      }
                      return reply;
                    }
                  );
                  return { ...comment, replies: updatedReplies };
                }
                return comment;
              });
              return { ...post, comments: updatedComments };
            } else if (commentId) {
              const updatedComments = (post.comments || []).map((comment) => {
                if (comment._id === commentId) {
                  return { ...comment, likes: response.data.likes };
                }
                return comment;
              });
              return { ...post, comments: updatedComments };
            } else {
              return { ...post, likes: response.data.likes };
            }
          }
          return post;
        })
      );
    } catch (error) {
      toast({
        title: "Error",
        description: error.response?.data?.msg || "Failed to like",
        variant: "destructive",
      });
    }
  };

  const handleShare = (post) => {
    const shareText = `Check out this post by ${post.username} on Khel Bhoomi:\n\n${post.content}`;
    navigator.clipboard
      .writeText(shareText)
      .then(() =>
        toast({
          title: "Copied to clipboard!",
          description: "Post content copied.",
        })
      )
      .catch(() =>
        toast({
          title: "Error",
          description: "Failed to copy content.",
          variant: "destructive",
        })
      );
  };

  const updatePostAchievement = (postId, achievement) => {
    setPosts((prev) =>
      prev.map((p) => {
        if (p._id === postId || p.id === postId) {
          return { ...p, achievement };
        }
        return p;
      })
    );
  };

  return {
    posts,
    setPosts,
    fetchPosts,
    createPost,
    deletePost,
    toggleLike,
    handleShare,
    updatePostAchievement,
  };
};
