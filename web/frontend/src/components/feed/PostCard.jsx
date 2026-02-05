import React from "react";
import { Link } from "react-router-dom";
import { Avatar, AvatarFallback } from "../ui/avatar";
import { Card, CardContent } from "../ui/card";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Input } from "../ui/input";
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
import { resolveMediaUrl, getRoleColor, getRoleIcon } from "../../utils/feedUtils.jsx";

const ReplyItem = ({
  reply,
  postId,
  commentId,
  user,
  onToggleLikeReply,
  onAddReply,
  onDeleteReply,
  replyingTo,
  setReplyingTo,
  newReply,
  setNewReply,
  depth = 0,
  parentReplyId = null,
}) => {
  const replyKey = `${commentId}-${reply._id}`;
  const isReplying = replyingTo[replyKey];

  return (
    <div className={`space-y-4 ${depth > 0 ? "ml-6 mt-2" : "mt-2"}`}>
      <div className="flex items-start space-x-2">
        <Avatar className="w-6 h-6">
          {reply?.user_profile_image || reply?.avatar ? (
            <img src={reply.user_profile_image || reply.avatar} alt={reply.username} className="w-full h-full object-cover" />
          ) : null}
          <AvatarFallback className="text-xs">
            {reply.username?.charAt(0)}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <div className="bg-slate-900/50 rounded-lg p-2 border border-slate-800">
            <p className="font-semibold text-xs text-slate-300">{reply.username}</p>
            <p className="text-xs text-slate-400">{reply.text}</p>
          </div>
          <div className="flex items-center space-x-4 mt-1 text-xs text-slate-500">
            <button
              onClick={() =>
                onToggleLikeReply(postId, commentId, reply._id, parentReplyId)
              }
              className={`hover:text-red-500 flex items-center space-x-1 ${reply.likes?.includes(user?._id) ? "text-red-500" : ""
                }`}
            >
              <Heart
                className={`h-3 w-3 ${reply.likes?.includes(user?._id) ? "fill-current" : ""
                  }`}
              />
              <span>Like ({reply.likes?.length || 0})</span>
            </button>
            {depth < 1 && (
              <button
                onClick={() =>
                  setReplyingTo((prev) => ({
                    ...prev,
                    [replyKey]: !prev[replyKey],
                  }))
                }
                className="hover:text-blue-500"
              >
                Reply
              </button>
            )}
            {user &&
              (reply.username === user.username ||
                reply.userId === user._id) && (
                <button
                  onClick={() =>
                    onDeleteReply(postId, commentId, reply._id, parentReplyId)
                  }
                  className="hover:text-red-500"
                >
                  Delete
                </button>
              )}
          </div>

          {/* Reply Input */}
          {isReplying && (
            <div className="flex space-x-2 mt-2">
              <Input
                placeholder="Write a reply..."
                value={newReply[replyKey] || ""}
                onChange={(e) =>
                  setNewReply((prev) => ({
                    ...prev,
                    [replyKey]: e.target.value,
                  }))
                }
                onKeyPress={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    onAddReply(postId, commentId, reply._id);
                  }
                }}
                className="text-sm h-8 bg-slate-900/50 border-slate-800 text-slate-200"
              />
              <Button
                size="sm"
                className="h-8 w-8 p-0"
                onClick={() => onAddReply(postId, commentId, reply._id)}
              >
                <Send className="h-3 w-3" />
              </Button>
            </div>
          )}

          {/* Recursive Nested Replies - Only show if depth < 1 */}
          {depth < 1 &&
            reply.replies?.map((nestedReply) => (
              <ReplyItem
                key={nestedReply._id}
                reply={nestedReply}
                postId={postId}
                commentId={commentId}
                user={user}
                onToggleLikeReply={onToggleLikeReply}
                onAddReply={onAddReply}
                onDeleteReply={onDeleteReply}
                replyingTo={replyingTo}
                setReplyingTo={setReplyingTo}
                newReply={newReply}
                setNewReply={setNewReply}
                depth={depth + 1}
                parentReplyId={reply._id}
              />
            ))}
        </div>
      </div>
    </div>
  );
};

const PostCard = ({
  post,
  user,
  onDeletePost,
  onToggleLike,
  onShare,
  onOpenAchievementModal,
  onOpenAiAnalysisModal,
  // Comments props
  isCommentsOpen,
  onToggleComments,
  newComment,
  onCommentChange,
  onAddComment,
  onDeleteComment,
  onToggleLikeComment,
  // Reply props
  replyingTo,
  setReplyingTo,
  newReply,
  setNewReply,
  onAddReply,
  onToggleLikeReply,
  onDeleteReply,
}) => {
  return (
    <Card className="bg-black/40 backdrop-blur-md border border-emerald-500/20 shadow-lg hover:shadow-xl transition-all duration-300 hover:border-emerald-500/40">
      <CardContent className="p-0">
        {/* Post Header */}
        <div className="p-6 pb-4">
          <div className="flex items-start space-x-4">
            <Avatar className="w-12 h-12">
              {post?.user_profile_image || post?.avatar ? (
                <img src={post.user_profile_image || post.avatar} alt={post.username} className="w-full h-full object-cover" />
              ) : null}
              <AvatarFallback className="bg-slate-800 text-slate-400 font-semibold">
                {post.username?.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-1">
                <Link to={`/${post.username}`} className="hover:underline">
                  <h4 className="font-semibold text-slate-200 text-lg hover:text-emerald-400 transition-colors">
                    {post.username}
                  </h4>
                </Link>
                <Badge
                  className={`text-xs px-2 py-1 border ${getRoleColor(
                    post.user_role
                  )}`}
                >
                  <span className="flex items-center space-x-1">
                    {getRoleIcon(post.user_role)}
                    <span className="capitalize">{post.user_role}</span>
                  </span>
                </Badge>
                {post.is_tournament_entry && (
                  <Badge className="text-xs px-2 py-1 border border-yellow-300 bg-yellow-50 text-yellow-700 flex items-center space-x-1">
                    <Trophy className="h-3 w-3" />
                    <span>Tournament entry</span>
                  </Badge>
                )}
              </div>
              <p className="text-sm text-slate-500">
                {new Date(post.created_at).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>

            {/* Post Actions */}
            {user && post?.username === user?.username ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onClick={() => onDeletePost(post._id || post.id)}
                    className="text-red-600"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete Post
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button variant="ghost" size="sm">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>

        {/* Post Content */}
        <div className="px-6 pb-4">
          <p className="text-slate-300 text-lg leading-relaxed mb-4">
            {post.content}
          </p>
          {post.image_url && (
            <div className="mb-4 rounded-xl overflow-hidden">
              <img
                src={resolveMediaUrl(post.image_url)}
                alt="Content"
                className="w-full h-auto max-h-96 object-cover"
              />
            </div>
          )}
          {post.video_url && (
            <div className="mb-4 rounded-xl overflow-hidden">
              <video
                src={resolveMediaUrl(post.video_url)}
                controls
                className="w-full h-auto max-h-96"
              />
            </div>
          )}

          {post.sports_tags?.length > 0 && (
            <div className="flex items-center justify-between mb-4">
              <div className="flex flex-wrap gap-2 mb-4">
                {post.sports_tags.map((tag, index) => (
                  <Badge
                    key={index}
                    variant="secondary"
                    className="text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                  >
                    #{tag}
                  </Badge>
                ))}
              </div>
              <div className="mb-2 flex justify-end">
                <Button
                  variant="secondary"
                  size="sm"
                  className="text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30"
                  onClick={() =>
                    onOpenAiAnalysisModal(
                      post._id,
                      post.output_video_url,
                      post.analysis_stats
                    )
                  }
                >
                  AI Analysis
                </Button>
              </div>
            </div>
          )}

          {post.achievement && (
            <div className="mb-2">
              <Button
                size="sm"
                variant="ghost"
                className="text-yellow-600 hover:bg-yellow-50"
                onClick={() =>
                  onOpenAchievementModal({
                    saveOnSubmit: user && post.username === user.username,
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

        {/* Post Footer Actions */}
        <div className="border-t border-slate-800/50 p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-6">
              <Button
                variant="ghost"
                size="sm"
                className={
                  post.likes?.includes(user?._id)
                    ? "text-red-500 bg-red-50"
                    : "hover:text-red-500 hover:bg-red-50"
                }
                onClick={() => onToggleLike(post._id)}
              >
                <Heart
                  className={`h-5 w-5 mr-2 ${post.likes?.includes(user?._id) ? "fill-current" : ""
                    }`}
                />
                {post.likes?.length || 0}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="hover:text-blue-500 hover:bg-blue-50"
                onClick={() => onToggleComments(post._id)}
              >
                <MessageCircle className="h-5 w-5 mr-2" />
                {post.comments?.length || 0}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="hover:text-green-500 hover:bg-green-50"
                onClick={() => onShare(post)}
              >
                <Share2 className="h-5 w-5 mr-2" />
                Share
              </Button>
            </div>
          </div>

          {/* Comments Section */}
          {isCommentsOpen && (
            <div className="space-y-4 border-t pt-4">
              <div className="flex space-x-3">
                <Input
                  placeholder="Add a comment..."
                  value={newComment || ""}
                  onChange={(e) => onCommentChange(post._id, e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      onAddComment(post._id);
                    }
                  }}
                  className="bg-slate-900/50 border-slate-800 text-slate-200"
                />
                <Button size="sm" onClick={() => onAddComment(post._id)}>
                  <Send className="h-4 w-4" />
                </Button>
              </div>

              {/* Display Comments */}
              {post.comments?.map((comment) => (
                <div key={comment._id} className="space-y-2">
                  <div className="flex items-start space-x-3">
                    <Avatar className="w-8 h-8">
                      {comment?.user_profile_image || comment?.avatar ? (
                        <img src={comment.user_profile_image || comment.avatar} alt={comment.username} className="w-full h-full object-cover" />
                      ) : null}
                      <AvatarFallback>
                        {comment.username?.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="bg-slate-900/50 rounded-lg p-3 border border-slate-800">
                        <p className="font-semibold text-sm text-slate-300">
                          {comment.username}
                        </p>
                        <p className="text-sm text-slate-400">{comment.text}</p>
                      </div>
                      <div className="flex items-center space-x-4 mt-1 text-xs text-slate-500">
                        <button
                          onClick={() =>
                            onToggleLikeComment(post._id, comment._id)
                          }
                          className={`hover:text-red-500 flex items-center space-x-1 ${comment.likes?.includes(user?._id)
                            ? "text-red-500"
                            : ""
                            }`}
                        >
                          <Heart
                            className={`h-3 w-3 ${comment.likes?.includes(user?._id)
                              ? "fill-current"
                              : ""
                              }`}
                          />
                          <span>Like ({comment.likes?.length || 0})</span>
                        </button>
                        <button
                          onClick={() =>
                            setReplyingTo((prev) => ({
                              ...prev,
                              [comment._id]: true,
                            }))
                          }
                          className="hover:text-blue-500"
                        >
                          Reply
                        </button>
                        {user && comment.username === user.username && (
                          <button
                            onClick={() =>
                              onDeleteComment(post._id, comment._id)
                            }
                            className="hover:text-red-500"
                          >
                            Delete
                          </button>
                        )}
                      </div>

                      {/* Reply Input */}
                      {replyingTo[comment._id] && (
                        <div className="flex space-x-2 mt-2">
                          <Input
                            placeholder="Write a reply..."
                            value={newReply[comment._id] || ""}
                            onChange={(e) =>
                              setNewReply((prev) => ({
                                ...prev,
                                [comment._id]: e.target.value,
                              }))
                            }
                            onKeyPress={(e) => {
                              if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault();
                                onAddReply(post._id, comment._id);
                              }
                            }}
                            className="text-sm bg-slate-900/50 border-slate-800 text-slate-200"
                          />
                          <Button
                            size="sm"
                            onClick={() => onAddReply(post._id, comment._id)}
                          >
                            <Send className="h-3 w-3" />
                          </Button>
                        </div>
                      )}

                      {/* Display Replies */}
                      {comment.replies?.map((reply) => (
                        <ReplyItem
                          key={reply._id}
                          reply={reply}
                          postId={post._id}
                          commentId={comment._id}
                          user={user}
                          onToggleLikeReply={onToggleLikeReply}
                          onAddReply={onAddReply}
                          onDeleteReply={onDeleteReply}
                          replyingTo={replyingTo}
                          setReplyingTo={setReplyingTo}
                          newReply={newReply}
                          setNewReply={setNewReply}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default PostCard;
