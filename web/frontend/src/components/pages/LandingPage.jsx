import React, { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Trophy,
  Star,
  Zap,
  Play,
  ArrowRight,
  Activity,
  Users,
  Target
} from "lucide-react";
import { Button } from "../ui/button";
import "../../App.css";
import { AboutSection } from "./AboutPage";
import { FeaturesSection } from "./FeaturesPage";

// Animation Variants
const slideUp = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 100, damping: 20 }
  }
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.15 }
  }
};

const LandingPage = () => {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      setTimeout(() => {
        const el = document.querySelector(location.hash);
        if (el) el.scrollIntoView({ behavior: "smooth" });
      }, 50);
    }
  }, [location.hash]);

  return (
    <div className="min-h-screen bg-slate-950 font-sans text-slate-50 selection:bg-purple-500/30 selection:text-purple-200">

      {/* Hero Section */}
      <div className="relative overflow-hidden min-h-[95vh] flex items-center justify-center">
        {/* Dynamic Background with Grey Grids and Motion Blur */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute inset-0 bg-slate-950 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,_rgba(17,24,39,0)_0%,_rgba(2,6,23,0.8)_100%)] z-10"></div>

          {/* Motion Elements - Animated Blobs */}
          <motion.div
            animate={{
              scale: [1, 1.2, 1],
              rotate: [0, 90, 0],
              opacity: [0.3, 0.5, 0.3]
            }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-[-10%] left-[20%] w-[600px] h-[600px] bg-purple-600/30 rounded-full blur-[100px]"
          />
          <motion.div
            animate={{
              scale: [1, 1.3, 1],
              x: [0, 100, 0],
              opacity: [0.2, 0.4, 0.2]
            }}
            transition={{ duration: 15, repeat: Infinity, ease: "easeInOut", delay: 2 }}
            className="absolute bottom-[-10%] right-[10%] w-[500px] h-[500px] bg-indigo-600/20 rounded-full blur-[100px]"
          />
          <motion.div
            animate={{
              scale: [1, 1.2, 1],
              y: [0, -50, 0],
              opacity: [0.2, 0.5, 0.2]
            }}
            transition={{ duration: 12, repeat: Infinity, ease: "easeInOut", delay: 1 }}
            className="absolute top-[40%] left-[-10%] w-[400px] h-[400px] bg-blue-600/20 rounded-full blur-[120px]"
          />
        </div>

        <div className="container relative z-20 px-6 mx-auto pt-32">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={staggerContainer}
            className="text-center max-w-5xl mx-auto"
          >
            {/* Badge */}
            <motion.div variants={slideUp} className="inline-flex items-center justify-center mb-8">
              <div className="flex items-center space-x-2 bg-slate-900/40 backdrop-blur-md border border-slate-700/50 px-5 py-2 rounded-full shadow-lg shadow-purple-500/10 hover:border-purple-500/50 transition-colors cursor-default">
                <Star className="h-4 w-4 text-amber-400 fill-amber-400" />
                <span className="text-slate-200 font-medium text-sm tracking-wide">
                  INDIA'S PREMIER SPORTS NETWORK
                </span>
              </div>
            </motion.div>

            {/* Main Headline */}
            <motion.h1 variants={slideUp} className="text-6xl md:text-8xl font-black text-white mb-6 leading-[1.1] tracking-tight">
              Welcome to <br />
              <span className="bg-gradient-to-r from-purple-400 via-pink-500 to-indigo-500 bg-clip-text text-transparent drop-shadow-2xl">
                Khel Bhoomi
              </span>
            </motion.h1>

            {/* Subtext */}
            <motion.p variants={slideUp} className="text-xl md:text-2xl text-slate-400 mb-12 max-w-3xl mx-auto leading-relaxed font-light">
              Where athletes shine, scouts discover champions, and fans celebrate the spirit of sports. Join the revolution.
            </motion.p>

            {/* CTA Buttons */}
            <motion.div variants={slideUp} className="flex flex-col sm:flex-row items-center justify-center gap-6 mb-20">
              <Button
                size="lg"
                onClick={() => navigate("/auth")}
                className="group relative h-16 px-10 text-lg bg-white text-slate-950 hover:bg-slate-200 rounded-2xl overflow-hidden shadow-[0_0_40px_-10px_rgba(168,85,247,0.5)] transition-all hover:scale-105"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-purple-100 to-white opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <span className="relative flex items-center font-bold">
                  Start Your Journey <Play className="ml-2 h-5 w-5 fill-current" />
                </span>
              </Button>

              <Button
                size="lg"
                variant="outline"
                onClick={() => navigate("/features#features")}
                className="h-16 px-10 text-lg border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 hover:border-purple-500/50 rounded-2xl backdrop-blur-sm transition-all"
              >
                Explore Features
              </Button>
            </motion.div>

            {/* Floating Stats - Glass Cards with improved animation */}
            <motion.div
              variants={slideUp}
              className="grid grid-cols-2 md:grid-cols-3 gap-6 max-w-4xl mx-auto"
            >
              {[
                { label: "Active Athletes", val: "10K+", icon: Activity, color: "text-emerald-400", bg: "bg-emerald-500/10" },
                { label: "Pro Scouts", val: "500+", icon: Target, color: "text-blue-400", bg: "bg-blue-500/10" },
                { label: "Community", val: "50K+", icon: Users, color: "text-purple-400", bg: "bg-purple-500/10" }
              ].map((stat, i) => (
                <motion.div
                  key={i}
                  whileHover={{ y: -5, scale: 1.02 }}
                  className="flex flex-col items-center p-6 rounded-2xl bg-slate-900/60 border border-slate-800 backdrop-blur-md shadow-xl hover:shadow-2xl hover:border-purple-500/30 transition-all duration-300 group"
                >
                  <div className={`p-4 rounded-full mb-4 ${stat.bg} group-hover:scale-110 transition-transform`}>
                    <stat.icon className={`h-8 w-8 ${stat.color}`} />
                  </div>
                  <div className="text-3xl font-bold text-white mb-1">{stat.val}</div>
                  <div className="text-slate-500 text-sm font-medium uppercase tracking-wider">{stat.label}</div>
                </motion.div>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* Features Section */}
      <section id="features" className="relative z-10 border-t border-slate-900/50">
        <FeaturesSection />
      </section>

      {/* About Section */}
      <section id="about" className="relative z-10 border-t border-slate-900/50">
        <AboutSection />
      </section>

    </div>
  );
};

export default LandingPage;
