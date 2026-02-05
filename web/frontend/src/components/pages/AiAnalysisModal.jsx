import React from "react";
import ReactDOM from "react-dom";
import { motion } from "framer-motion";
import { X } from "lucide-react";
import { Button } from "../ui/button";

const AiAnalysisModal = ({
  isOpen,
  onOpenChange,
  videoUrl,
  grade,
  resolveMediaUrl,
}) => {
  if (!isOpen) return null;

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        onClick={() => onOpenChange(false)}
      ></div>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-slate-950 border border-slate-800 rounded-xl w-full max-w-2xl overflow-hidden shadow-2xl relative z-10"
      >
        <div className="flex items-center justify-between p-6 border-b border-slate-800 bg-slate-900/50">
          <h2 className="text-xl font-bold text-slate-100">
            AI Video Analysis
          </h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="text-slate-400 hover:text-white hover:bg-gray-400/30"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="p-6 space-y-6">
          {/* Video Player */}
          <div>
            <h3 className="text-sm font-semibold mb-3 text-slate-300">
              Analyzed Video
            </h3>
            <div className="rounded-xl overflow-hidden bg-slate-900 border border-slate-800 relative">
              {videoUrl ? (
                <video
                  src={resolveMediaUrl(videoUrl)}
                  controls
                  className="w-full h-auto max-h-96"
                >
                  Your browser does not support the video tag.
                </video>
              ) : (
                <div className="w-full h-64 bg-slate-900 flex items-center justify-center">
                  <p className="text-slate-500">Video loading...</p>
                </div>
              )}
            </div>
          </div>

          {/* Grade Section */}
          <div>
            <h3 className="text-sm font-semibold mb-3 text-slate-300">
              Performance Grade
            </h3>
            <div className="p-6 bg-slate-900/50 rounded-xl border border-slate-800">
              {grade ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {Object.entries(grade).map(([key, value]) => (
                    <div
                      key={key}
                      className="bg-slate-900 p-4 rounded-lg border border-slate-700 hover:border-emerald-500/30 transition-colors"
                    >
                      <h4 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-2">
                        {key.replace(/_/g, " ")}
                      </h4>
                      <div className="text-lg font-bold text-slate-200">
                        {typeof value === "object"
                          ? JSON.stringify(value)
                          : value}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="animate-pulse flex flex-col items-center">
                    <div className="h-4 w-32 bg-slate-800 rounded mb-3"></div>
                    <p className="text-slate-500 text-sm">
                      AI is analyzing your performance...
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>,
    document.body
  );
};

export default AiAnalysisModal;
