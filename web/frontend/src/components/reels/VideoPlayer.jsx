import React, { useRef, useEffect, useState } from "react";
import { resolveMediaUrl } from "../../utils/feedUtils";
import { Heart, Share2, Music } from "lucide-react";
import { Avatar, AvatarFallback } from "../ui/avatar";
import { Button } from "../ui/button";
import { useAuth } from "../../context/AuthContext";

const VideoPlayer = ({ reel, onLike }) => {
  const { user } = useAuth();
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);

  useEffect(() => {
    if (reel) {
      setLikeCount(reel.likes?.length || 0);
      if (user) {
        setIsLiked(reel.likes?.includes(user._id) || reel.likes?.includes(user.id) || false);
      }
    }
  }, [reel, user]);

  useEffect(() => {
    const options = {
      root: null,
      rootMargin: "0px",
      threshold: 0.6, // Play when 60% visible
    };

    const handleIntersection = (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          videoRef.current
            ?.play()
            .then(() => setIsPlaying(true))
            .catch((e) => console.log("Autoplay prevented", e));
        } else {
          videoRef.current?.pause();
          setIsPlaying(false);
        }
      });
    };

    const observer = new IntersectionObserver(handleIntersection, options);

    if (videoRef.current) {
      observer.observe(videoRef.current);
    }

    return () => {
      if (videoRef.current) {
        observer.unobserve(videoRef.current);
      }
    };
  }, []);

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
        setIsPlaying(false);
      } else {
        videoRef.current.play();
        setIsPlaying(true);
      }
    }
  };

  const handleLike = () => {
    // Optimistic update
    if (isLiked) {
      setLikeCount((prev) => prev - 1);
      setIsLiked(false);
    } else {
      setLikeCount((prev) => prev + 1);
      setIsLiked(true);
    }
    
    onLike(reel._id);
  };

  return (
    <div className="relative h-screen w-full snap-start flex items-center justify-center bg-black">
      {/* Video */}
      <video
        ref={videoRef}
        src={resolveMediaUrl(reel.url)}
        className="h-full w-full object-cover md:max-w-md" // Mobile first, md restricts width for desktop "feed" feel
        loop
        playsInline
        onClick={togglePlay}
      />

      {/* Overlay UI */}
      <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/60 to-transparent md:max-w-md md:mx-auto">
        <div className="flex items-end justify-between">
          <div className="space-y-2 text-white flex-1 mr-12">
            <div className="flex items-center space-x-2">
              <Avatar className="h-8 w-8 border-2 border-white">
                <AvatarFallback className="text-black text-xs font-bold">
                  {reel.creator?.username?.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <h3 className="font-bold text-sm drop-shadow-md">
                @{reel.creator?.username}
              </h3>
            </div>
            <p className="text-sm drop-shadow-md">{reel.caption}</p>
            <div className="flex items-center space-x-2 text-xs opacity-80">
              <Music className="h-3 w-3" />
              <span>Original Audio</span>
            </div>
          </div>

          {/* Right Action Bar */}
          <div className="space-y-6 flex flex-col items-center pb-4">
            <div className="flex flex-col items-center">
              <Button
                variant="ghost"
                size="icon"
                className={`rounded-full h-10 w-10 bg-black/20 backdrop-blur-sm hover:bg-black/40 ${
                  isLiked ? "text-red-500" : "text-white"
                }`}
                onClick={handleLike}
              >
                <Heart className={`h-6 w-6 ${isLiked ? "fill-current" : ""}`} />
              </Button>
              <span className="text-white text-xs mt-1 font-semibold drop-shadow-md">
                {likeCount}
              </span>
            </div>

            <div className="flex flex-col items-center">
               <Button
                variant="ghost"
                size="icon"
                className="rounded-full h-10 w-10 bg-black/20 backdrop-blur-sm hover:bg-black/40 text-white"
              >
                <Share2 className="h-6 w-6" />
              </Button>
               <span className="text-white text-xs mt-1 font-semibold drop-shadow-md">
                Share
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoPlayer;
