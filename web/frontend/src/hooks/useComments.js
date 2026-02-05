import { useState } from "react";
import axios from "axios";
import { API } from "../lib/api";
import { useAuth } from "../context/AuthContext";

export const useComments = (posts, setPosts, toast) => {
  const [comments, setComments] = useState({});
  const [newComment, setNewComment] = useState({});
  const [replyingTo, setReplyingTo] = useState({});
  const [newReply, setNewReply] = useState({});
  const { user } = useAuth();

  const toggleComments = (postId) =>
    setComments((prev) => ({ ...prev, [postId]: !prev[postId] }));

  const addComment = async (postId) => {
    const commentText = newComment[postId]?.trim();
    if (!commentText) return;

    try {
      const response = await axios.post(`${API}/posts/${postId}/comments`, {
        text: commentText,
      });
      setPosts(
        posts.map((post) => {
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
      toast({ title: "Comment added", description: "Successfully added." });
    } catch (error) {
      toast({
        title: "Error",
        description: error.response?.data?.msg || "Failed to add comment",
        variant: "destructive",
      });
    }
  };

  const addReply = async (postId, commentId, replyId) => {
    const inputKey = replyId ? `${commentId}-${replyId}` : commentId;
    const replyText = newReply[inputKey]?.trim();

    if (!replyText) return;

    try {
      let response;
      if (replyId) {
        // Nested reply
        response = await axios.post(
          `${API}/posts/${postId}/comments/${commentId}/replies/${replyId}`,
          { text: replyText }
        );
      } else {
        // Direct reply
        response = await axios.post(
          `${API}/posts/${postId}/comments/${commentId}/replies`,
          { text: replyText }
        );
      }

      setPosts(
        posts.map((post) => {
          if (post._id === postId || post.id === postId) {
            const updatedComments = (post.comments || []).map((c) => {
              if (c._id === commentId) {
                // Helper to add reply recursively
                const appendReply = (replies) => {
                  return replies.map((r) => {
                    if (r._id === replyId) {
                      return {
                        ...r,
                        replies: [...(r.replies || []), response.data],
                      };
                    }
                    if (r.replies) {
                      return { ...r, replies: appendReply(r.replies) };
                    }
                    return r;
                  });
                };

                if (!replyId) {
                  return {
                    ...c,
                    replies: [...(c.replies || []), response.data],
                  };
                } else {
                  return { ...c, replies: appendReply(c.replies || []) };
                }
              }
              return c;
            });
            return { ...post, comments: updatedComments };
          }
          return post;
        })
      );

      setNewReply((prev) => ({ ...prev, [inputKey]: "" }));
      setReplyingTo((prev) => {
        const newState = { ...prev };
        delete newState[inputKey];
        return newState;
      });
      toast({ title: "Reply added", description: "Successfully added." });
    } catch (error) {
      toast({
        title: "Error",
        description: error.response?.data?.msg || "Failed to add reply",
        variant: "destructive",
      });
    }
  };

  const deleteReply = async (postId, commentId, replyId, parentReplyId = null) => {
    try {
      if (parentReplyId) {
        // Delete nested reply
        await axios.delete(
          `${API}/posts/${postId}/comments/${commentId}/replies/${parentReplyId}/replies/${replyId}`
        );
      } else {
        // Delete direct reply
        await axios.delete(
          `${API}/posts/${postId}/comments/${commentId}/replies/${replyId}`
        );
      }

      setPosts(
        posts.map((post) => {
          if (post._id === postId || post.id === postId) {
            const updatedComments = (post.comments || []).map((c) => {
              if (c._id === commentId) {
                // Recursive deletion function
                const removeReply = (replies) => {
                  return replies
                    .filter((r) => r._id !== replyId)
                    .map((r) => ({
                      ...r,
                      replies: r.replies ? removeReply(r.replies) : [],
                    }));
                };

                return {
                  ...c,
                  replies: removeReply(c.replies || []),
                };
              }
              return c;
            });
            return { ...post, comments: updatedComments };
          }
          return post;
        })
      );
      toast({ title: "Reply deleted", description: "Successfully deleted." });
    } catch {
      toast({
        title: "Error",
        description: "Failed to delete reply",
        variant: "destructive",
      });
    }
  };

  const toggleLikeComment = async (postId, commentId) => {
    try {
      await axios.post(`${API}/posts/${postId}/comments/${commentId}/like`);
      setPosts(
        posts.map((post) => {
          if (post._id === postId || post.id === postId) {
            const updatedComments = (post.comments || []).map((c) => {
              if (c._id === commentId) {
                const userId = user?._id || user?.id;
                if (!userId) return c;

                const likes = c.likes || [];
                const hasLiked = likes.includes(userId);
                return {
                  ...c,
                  likes: hasLiked
                    ? likes.filter((id) => id !== userId)
                    : [...likes, userId],
                };
              }
              return c;
            });
            return { ...post, comments: updatedComments };
          }
          return post;
        })
      );
    } catch (error) {
      console.error(error);
      toast({
        title: "Error",
        description: "Failed to like comment",
        variant: "destructive",
      });
    }
  };

  const toggleLikeReply = async (postId, commentId, replyId, parentReplyId = null) => {
    try {
      if (parentReplyId) {
        // Like nested reply
        await axios.post(
          `${API}/posts/${postId}/comments/${commentId}/replies/${parentReplyId}/replies/${replyId}/like`
        );
      } else {
        // Like direct reply
        await axios.post(
          `${API}/posts/${postId}/comments/${commentId}/replies/${replyId}/like`
        );
      }

      setPosts(
        posts.map((post) => {
          if (post._id === postId || post.id === postId) {
            const updatedComments = (post.comments || []).map((c) => {
              if (c._id === commentId) {
                // Recursive update for nested replies
                const updateReplyLikes = (replies) => {
                  return replies.map((r) => {
                    if (r._id === replyId) {
                      const userId = user?._id || user?.id; // Use user from context
                      if (!userId) return r;

                      const likes = r.likes || [];
                      const hasLiked = likes.includes(userId);
                      return {
                        ...r,
                        likes: hasLiked
                          ? likes.filter((id) => id !== userId)
                          : [...likes, userId],
                      };
                    }
                    if (r.replies) {
                      return { ...r, replies: updateReplyLikes(r.replies) };
                    }
                    return r;
                  });
                };

                return { ...c, replies: updateReplyLikes(c.replies || []) };
              }
              return c;
            });
            return { ...post, comments: updatedComments };
          }
          return post;
        })
      );
    } catch (error) {
      console.error(error);
      toast({
        title: "Error",
        description: "Failed to like reply",
        variant: "destructive",
      });
    }
  };

  const deleteComment = async (postId, commentId) => {
    try {
      await axios.delete(`${API}/posts/${postId}/comments/${commentId}`);
      setPosts(
        posts.map((post) => {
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
      toast({ title: "Comment deleted", description: "Successfully deleted." });
    } catch {
      toast({
        title: "Error",
        description: "Failed to delete comment",
        variant: "destructive",
      });
    }
  };

  return {
    comments,
    setComments,
    toggleComments,
    addComment,
    newComment,
    setNewComment,
    addReply,
    replyingTo,
    setReplyingTo,
    newReply,
    setNewReply,
    deleteComment,
    deleteReply,
    toggleLikeComment,
    toggleLikeReply,
  };
};
