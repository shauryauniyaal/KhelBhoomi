import React from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Trophy,
  Target,
  Star,
  Users,
  Heart,
  Zap,
  Globe,
  Shield,
  ArrowRight
} from "lucide-react";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Avatar, AvatarFallback } from "../ui/avatar";
import "../../App.css";

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.2
    }
  }
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: {
      type: "spring",
      stiffness: 100
    }
  }
};

const glowVariants = {
  initial: { opacity: 0.5, scale: 1 },
  hover: {
    opacity: 1,
    scale: 1.2,
    transition: { duration: 0.3 }
  }
};

export const AboutSection = () => {
  const navigate = useNavigate();

  return (
    <div className="relative min-h-screen bg-slate-950 text-slate-50 overflow-hidden font-sans selection:bg-purple-500/30 selection:text-purple-200">
      {/* Background Glow Effects */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-600/20 rounded-full blur-[120px] animate-pulse"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-600/20 rounded-full blur-[120px] animate-pulse delay-1000"></div>
        <div className="absolute top-[40%] left-[40%] w-[20%] h-[20%] bg-cyan-500/10 rounded-full blur-[80px]"></div>
      </div>

      <div className="container relative z-10 mx-auto px-6 py-24">

        {/* Hero Section */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={containerVariants}
          className="text-center mb-24"
        >
          <motion.div variants={itemVariants} className="inline-flex items-center space-x-2 bg-slate-900/50 border border-slate-800 backdrop-blur-md px-4 py-1.5 rounded-full mb-8 shadow-lg shadow-purple-500/10 hover:border-purple-500/50 transition-colors">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-purple-500"></span>
            </span>
            <span className="text-slate-300 font-medium text-sm tracking-wide">REVOLUTIONIZING SPORTS</span>
          </motion.div>

          <motion.h1
            variants={itemVariants}
            className="text-5xl md:text-7xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-200 to-slate-400 mb-8 leading-tight tracking-tight"
          >
            We Are <span className="bg-gradient-to-r from-purple-400 to-indigo-500 bg-clip-text text-transparent">Khel Bhoomi</span>
          </motion.h1>

          <motion.p
            variants={itemVariants}
            className="text-xl md:text-2xl text-slate-400 max-w-3xl mx-auto leading-relaxed font-light"
          >
            Forging the future of Indian sports by bridging the gap between raw talent and global opportunity.
          </motion.p>
        </motion.div>

        {/* Stats Section with Glow Cards */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={containerVariants}
          className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-32"
        >
          {[
            { label: "Active Athletes", value: "10K+", icon: Users, color: "from-blue-500 to-cyan-400" },
            { label: "Scouts Onboard", value: "500+", icon: Target, color: "from-purple-500 to-pink-400" },
            { label: "Matches Played", value: "1M+", icon: Trophy, color: "from-amber-400 to-orange-500" }
          ].map((stat, index) => (
            <motion.div
              key={index}
              variants={itemVariants}
              whileHover={{ y: -10 }}
              className="relative group"
            >
              <div className={`absolute -inset-0.5 bg-gradient-to-r ${stat.color} opacity-30 group-hover:opacity-75 blur transition duration-500 rounded-2xl`}></div>
              <div className="relative h-full bg-slate-900 border border-slate-800 rounded-2xl p-8 flex flex-col items-center justify-center overflow-hidden">
                <div className="absolute inset-0 bg-grid-white/[0.02] opacity-50"></div>
                <stat.icon className="h-10 w-10 text-slate-400 mb-4 group-hover:text-white transition-colors duration-300" />
                <h3 className="text-5xl font-bold text-white mb-2 tracking-tight group-hover:scale-110 transition-transform duration-300">{stat.value}</h3>
                <p className="text-slate-400 font-medium uppercase tracking-wider text-sm">{stat.label}</p>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Mission & Vision - Split Layout */}
        <div className="grid md:grid-cols-2 gap-16 items-center mb-32">
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <Badge variant="outline" className="mb-6 border-purple-500/30 text-purple-300 py-1.5 px-4 text-sm font-medium backdrop-blur-sm">OUR MISSION</Badge>
            <h2 className="text-4xl md:text-5xl font-bold mb-6 leading-tight">
              Democratizing <br />
              <span className="text-purple-400">Sports Excellence</span>
            </h2>
            <p className="text-lg text-slate-400 mb-8 leading-relaxed">
              We believe talent exists everywhere, but opportunity does not. Our platform dismantles geographical and economic barriers, ensuring that a young cricketer in a remote village has the same visibility as one in a metro city.
            </p>

            <div className="space-y-6">
              {[
                { title: "Universal Access", desc: "Free platform for all aspiring grassroots athletes." },
                { title: "Data-Driven Scouting", desc: "A.I. powered analytics to identify potential champions." },
                { title: "Community Support", desc: "Crowdfunding and mentorship for rising stars." }
              ].map((item, idx) => (
                <div key={idx} className="flex items-start">
                  <div className="flex-shrink-0 mt-1 mr-4">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-slate-800 border border-slate-700 text-purple-400">
                      <Zap size={16} />
                    </div>
                  </div>
                  <div>
                    <h4 className="text-lg font-semibold text-slate-200">{item.title}</h4>
                    <p className="text-slate-500">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="relative"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-purple-500 to-indigo-600 rounded-3xl blur-2xl opacity-20 transform rotate-6"></div>
            <div className="relative bg-slate-900 border border-slate-800 rounded-3xl p-10 overflow-hidden shadow-2xl">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                <Star size={120} />
              </div>
              <h3 className="text-3xl font-bold mb-8">Our Vision</h3>
              <p className="text-slate-300 text-lg mb-8 leading-relaxed">
                "To create a world where every sporting dream gets a fair chance to fly. We envision an India where sports is not just a hobby, but a viable, celebrated career path accessible to all."
              </p>
              <div className="flex items-center space-x-4 pt-8 border-t border-slate-800">
                <div className="h-12 w-12 rounded-full bg-slate-800 flex items-center justify-center text-2xl">🚀</div>
                <div>
                  <p className="text-white font-semibold">Project 2030</p>
                  <p className="text-slate-500 text-sm">Targeting 50 Olympic Medals for India</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Core Values Grid */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={containerVariants}
          className="mb-32"
        >
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Values That Drive Us</h2>
            <p className="text-slate-400 max-w-2xl mx-auto">Built on the foundation of integrity, passion, and relentless innovation.</p>
          </div>

          <div className="grid md:grid-cols-4 gap-6">
            {[
              { title: "Innovation", icon: Zap, desc: "Pushing boundaries with tech." },
              { title: "Inclusivity", icon: Globe, desc: "Sports for everyone, everywhere." },
              { title: "Integrity", icon: Shield, desc: "Transparent & fair play." },
              { title: "Passion", icon: Heart, desc: "Fueled by love for the game." }
            ].map((val, idx) => (
              <motion.div
                key={idx}
                variants={itemVariants}
                whileHover={{ scale: 1.05 }}
                className="bg-slate-900/40 backdrop-blur-sm border border-slate-800 p-8 rounded-2xl hover:bg-slate-800/60 hover:border-purple-500/30 transition-all duration-300 text-center group"
              >
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-slate-800 group-hover:bg-purple-500/20 text-slate-400 group-hover:text-purple-400 mb-6 transition-colors">
                  <val.icon size={28} />
                </div>
                <h3 className="text-xl font-bold text-slate-200 mb-2">{val.title}</h3>
                <p className="text-slate-500">{val.desc}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* CTA Section */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="relative rounded-[2.5rem] overflow-hidden bg-slate-900 border border-slate-800"
        >
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-purple-600/20 rounded-full blur-[100px] -mr-32 -mt-32 pointer-events-none"></div>
          <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-indigo-600/20 rounded-full blur-[80px] -ml-20 -mb-20 pointer-events-none"></div>

          <div className="relative z-10 px-8 py-20 text-center">
            <h2 className="text-4xl md:text-6xl font-bold text-white mb-8 tracking-tight">
              Ready to Change the Game?
            </h2>
            <p className="text-xl text-slate-400 mb-12 max-w-2xl mx-auto">
              Join the ecosystem that is reshaping the future of sports in India. Whether you play, scout, or cheer - we need you.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
              <Button
                onClick={() => navigate("/auth")}
                size="lg"
                className="group relative px-8 py-6 text-lg bg-white text-slate-950 hover:bg-slate-200 border-0 rounded-xl overflow-hidden shadow-[0_0_20px_rgba(255,255,255,0.3)] transition-all transform hover:-translate-y-1"
              >
                <span className="relative z-10 font-bold flex items-center">
                  Join the Revolution <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-purple-200 to-white opacity-0 group-hover:opacity-100 transition-opacity"></div>
              </Button>
            </div>
          </div>
        </motion.div>

      </div>
    </div>
  );
};

const AboutPage = () => {
  return (
    <>
      <AboutSection />
    </>
  );
};

export default AboutPage;
