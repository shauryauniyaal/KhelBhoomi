import React, { useState } from "react";
import { Avatar, AvatarFallback } from "../ui/avatar";
import { Plus, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const Stories = () => {
  const [selectedStory, setSelectedStory] = useState(null);

  const stories = [
    {
      id: 1,
      user: null,
      img: null,
      isUser: true,
    },
    {
      id: 2,
      user: "Virat K.",
      img: "https://images.unsplash.com/photo-1566417713940-fe7c737a9ef2?w=150&h=250&fit=crop",
      storyImg:
        "https://images.unsplash.com/photo-1517466787929-bc90951d0974?w=600&h=1000&fit=crop",
    },
    {
      id: 3,
      user: "Saina N.",
      img: "https://images.unsplash.com/photo-1542300058-b94b8ab7411b?w=150&h=250&fit=crop",
      storyImg:
        "https://images.unsplash.com/photo-1626224583764-847890e058f5?w=600&h=1000&fit=crop",
    },
    {
      id: 4,
      user: "Sunil C.",
      img: "https://images.unsplash.com/photo-1528763380143-65b3ac89a3ff?w=150&h=250&fit=crop",
      storyImg:
        "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=600&h=1000&fit=crop",
    },
    {
      id: 5,
      user: "Mary K.",
      img: "https://images.unsplash.com/photo-1549476464-37392f717541?w=150&h=250&fit=crop",
      storyImg:
        "https://images.unsplash.com/photo-1552674605-469555f07456?w=600&h=1000&fit=crop",
    },
    {
      id: 6,
      user: "Neeraj C.",
      img: "https://images.unsplash.com/photo-1544348801-ababd295b729?w=150&h=250&fit=crop",
      storyImg:
        "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=600&h=1000&fit=crop",
    },
    {
      id: 7,
      user: "PV Sindhu",
      img: "https://images.unsplash.com/photo-1628891890377-571b7829871e?w=150&h=250&fit=crop",
      storyImg:
        "https://images.unsplash.com/photo-1612872087720-bb876e2e67d1?w=600&h=1000&fit=crop",
    },
  ];

  const handleStoryClick = (story) => {
    if (story.isUser) {
      // Mock "Add Story" Action
      console.log("Open Camera/Upload Modal");
    } else {
      setSelectedStory(story);
    }
  };

  return (
    <>
      <div className="mb-8">
        <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
          {stories.map((story) => (
            <motion.div
              key={story.id}
              whileHover={{ scale: 1.05, rotate: 1 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => handleStoryClick(story)}
              className="relative flex-shrink-0 w-28 h-48 rounded-2xl overflow-hidden cursor-pointer group shadow-lg shadow-emerald-900/20"
            >
              <img
                src={story.img}
                alt={story.user}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/90"></div>
              <div className="absolute bottom-3 left-0 right-0 text-center px-1">
                {story.isUser ? (
                  <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-emerald-500 rounded-full p-2 border-4 border-black group-hover:bg-emerald-400 transition-colors">
                    <Plus className="w-5 h-5 text-white" />
                  </div>
                ) : (
                  <div className="rounded-full p-[2px] bg-gradient-to-tr from-emerald-400 to-green-600 inline-block mb-1">
                    <Avatar className="w-8 h-8 border-2 border-black">
                      <AvatarFallback className="bg-emerald-900 text-emerald-200 text-xs">
                        {story.user[0]}
                      </AvatarFallback>
                    </Avatar>
                  </div>
                )}
                <p className="text-white text-xs font-bold truncate drop-shadow-md">
                  {story.user}
                </p>
              </div>
              {!story.isUser && (
                <div className="absolute inset-0 rounded-2xl border-2 border-emerald-500/0 group-hover:border-emerald-500/50 transition-all pointer-events-none"></div>
              )}
            </motion.div>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {selectedStory && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] bg-black/90 flex items-center justify-center p-4 backdrop-blur-md"
            onClick={() => setSelectedStory(null)}
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="relative w-full max-w-md aspect-[9/16] rounded-xl overflow-hidden bg-black shadow-2xl border border-slate-800"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={selectedStory.storyImg || selectedStory.img}
                alt="Story"
                className="w-full h-full object-cover"
              />
              <div className="absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black/80 to-transparent flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Avatar className="w-8 h-8 border border-white/20">
                    <img src={selectedStory.img} className="object-cover" />
                  </Avatar>
                  <span className="text-white font-semibold text-sm">
                    {selectedStory.user}
                  </span>
                </div>
                <button
                  onClick={() => setSelectedStory(null)}
                  className="text-white/80 hover:text-white"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Progress Bar Mock */}
              <div className="absolute top-1 left-2 right-2 flex gap-1 h-1">
                <div className="flex-1 bg-white/30 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: "0%" }}
                    animate={{ width: "100%" }}
                    transition={{ duration: 5, ease: "linear" }}
                    className="h-full bg-white"
                    onAnimationComplete={() => setSelectedStory(null)}
                  />
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Stories;
