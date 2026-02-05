import React from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Trophy,
  Target,
  Heart,
  MessageCircle,
  Camera,
  Bell,
  Search,
  Zap,
  Shield
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../ui/card";
import "../../App.css";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { type: "spring", stiffness: 100 }
  }
};

export const FeaturesSection = () => {
  return (
    <div className="relative py-32 bg-slate-950 text-slate-50 overflow-hidden">
      {/* Background Elements - Grey Grid */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none"></div>

      <div className="container relative z-10 mx-auto px-6">

        {/* Header */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={containerVariants}
          className="text-center mb-20"
        >
          <motion.h2 variants={itemVariants} className="text-4xl md:text-5xl font-bold mb-6 text-white">
            Powerful Features
          </motion.h2>
          <motion.p variants={itemVariants} className="text-xl text-slate-400 max-w-3xl mx-auto font-light">
            Everything you need to excel in sports, connect with like-minded individuals, and showcase your talent to the world.
          </motion.p>
        </motion.div>

        {/* Main 3 Vertical Cards */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={containerVariants}
          className="grid lg:grid-cols-3 gap-8 mb-24"
        >
          {/* Athletes Card */}
          <motion.div variants={itemVariants} className="group" whileHover={{ y: -10 }}>
            <Card className="relative h-full bg-slate-900/60 border-slate-800 backdrop-blur-md text-slate-100 p-2 overflow-hidden transition-colors hover:bg-slate-900/80 hover:border-blue-500/30">
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none"></div>
              <CardHeader>
                <div className="w-14 h-14 bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border border-blue-500/20 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                  <Trophy className="h-7 w-7 text-blue-400" />
                </div>
                <CardTitle className="text-2xl text-white">For Athletes</CardTitle>
                <CardDescription className="text-slate-400">Showcase your talent and get discovered</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 relative z-10">
                {[
                  { title: "Digital Portfolio", desc: "Stats, achievements & highlights." },
                  { title: "Performance Tracking", desc: "Monitor goals & improvements." },
                  { title: "Scout Connections", desc: "Direct access to recruiters." }
                ].map((item, i) => (
                  <div key={i} className="flex items-start space-x-3 p-3 rounded-xl hover:bg-white/5 transition-colors">
                    <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-2.5 shadow-[0_0_8px_rgba(59,130,246,0.8)]"></div>
                    <div>
                      <h4 className="font-semibold text-slate-200 text-sm">{item.title}</h4>
                      <p className="text-xs text-slate-500">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </motion.div>

          {/* Scouts Card */}
          <motion.div variants={itemVariants} className="group" whileHover={{ y: -10 }}>
            <Card className="relative h-full bg-slate-900/60 border-slate-800 backdrop-blur-md text-slate-100 p-2 overflow-hidden transition-colors hover:bg-slate-900/80 hover:border-green-500/30">
              <div className="absolute top-0 right-0 w-32 h-32 bg-green-500/10 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none"></div>
              <CardHeader>
                <div className="w-14 h-14 bg-gradient-to-br from-green-500/10 to-emerald-500/10 border border-green-500/20 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                  <Target className="h-7 w-7 text-green-400" />
                </div>
                <CardTitle className="text-2xl text-white">For Scouts</CardTitle>
                <CardDescription className="text-slate-400">Discover and evaluate emerging talent</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 relative z-10">
                {[
                  { title: "Talent Database", desc: "Comprehensive athlete search." },
                  { title: "Advanced Filters", desc: "Filter by skill, age, location." },
                  { title: "Direct Messaging", desc: "Connect with future stars." }
                ].map((item, i) => (
                  <div key={i} className="flex items-start space-x-3 p-3 rounded-xl hover:bg-white/5 transition-colors">
                    <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-2.5 shadow-[0_0_8px_rgba(34,197,94,0.8)]"></div>
                    <div>
                      <h4 className="font-semibold text-slate-200 text-sm">{item.title}</h4>
                      <p className="text-xs text-slate-500">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </motion.div>

          {/* Fans Card */}
          <motion.div variants={itemVariants} className="group" whileHover={{ y: -10 }}>
            <Card className="relative h-full bg-slate-900/60 border-slate-800 backdrop-blur-md text-slate-100 p-2 overflow-hidden transition-colors hover:bg-slate-900/80 hover:border-purple-500/30">
              <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none"></div>
              <CardHeader>
                <div className="w-14 h-14 bg-gradient-to-br from-purple-500/10 to-pink-500/10 border border-purple-500/20 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                  <Heart className="h-7 w-7 text-purple-400" />
                </div>
                <CardTitle className="text-2xl text-white">For Fans</CardTitle>
                <CardDescription className="text-slate-400">Support your favorite athletes</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 relative z-10">
                {[
                  { title: "Follow Journeys", desc: "Stay updated with athletes." },
                  { title: "Live Discussions", desc: "Engage with the community." },
                  { title: "Real-time Updates", desc: "Match scores & news." }
                ].map((item, i) => (
                  <div key={i} className="flex items-start space-x-3 p-3 rounded-xl hover:bg-white/5 transition-colors">
                    <div className="w-1.5 h-1.5 bg-purple-500 rounded-full mt-2.5 shadow-[0_0_8px_rgba(168,85,247,0.8)]"></div>
                    <div>
                      <h4 className="font-semibold text-slate-200 text-sm">{item.title}</h4>
                      <p className="text-xs text-slate-500">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </motion.div>
        </motion.div>

        {/* Tech Features Grid */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={containerVariants}
        >
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">Technical Excellence</h2>
            <p className="text-slate-400">Built with modern tech for a seamless experience.</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: MessageCircle, title: "Real-time Chat", desc: "Instant messaging & groups.", color: "text-indigo-400" },
              { icon: Camera, title: "Media Upload", desc: "HD photos and videos.", color: "text-pink-400" },
              { icon: Bell, title: "Smart Alerts", desc: "AI-driven notifications.", color: "text-amber-400" },
              { icon: Search, title: "Deep Search", desc: "Find granular stats easily.", color: "text-cyan-400" },
            ].map((feat, i) => (
              <motion.div
                key={i}
                variants={itemVariants}
                whileHover={{ y: -5 }}
                className="bg-slate-900/40 border border-slate-800/60 rounded-xl p-6 hover:bg-slate-800/80 hover:border-purple-500/30 transition-all text-center group backdrop-blur-sm"
              >
                <div className={`w-12 h-12 rounded-lg bg-slate-800/50 flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform ${feat.color}`}>
                  <feat.icon size={24} />
                </div>
                <h3 className="text-lg font-bold text-slate-200 mb-2">{feat.title}</h3>
                <p className="text-xs text-slate-500">{feat.desc}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>

      </div>
    </div>
  );
};

const FeaturesPage = () => {
  return (
    <>
      <FeaturesSection />
    </>
  );
};

export default FeaturesPage;
