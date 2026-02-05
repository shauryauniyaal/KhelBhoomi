import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../hooks/use-toast";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { motion, AnimatePresence } from "framer-motion";
import {
  Trophy,
  User,
  Mail,
  Lock,
  Calendar,
  ArrowRight,
  Target
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { API } from "../../lib/api";

const AuthPage = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    full_name: "",
    role: "fan",
    date_of_birth: "",
    sports: [],
  });
  const [sportQuery, setSportQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [errorMsg, seterrorMsg] = useState(null);

  const sportOptions = [
    "Cricket", "Football", "Hockey", "Kabaddi", "Basketball",
    "Volleyball", "Badminton", "Athletics", "Swimming", "Wrestling",
    "Table Tennis", "Boxing", "Shooting", "Tennis"
  ];

  const fillDemoCredentials = (username, password) => {
    setFormData({ ...formData, username, password });
    toast({
      title: "Demo credentials filled!",
      description: `Ready to login as ${username}`,
    });
  };

  const handleRoleChange = (value) => {
    setFormData({ ...formData, role: value, sports: value === "athlete" ? formData.sports : [] });
    if (value !== "athlete") setSportQuery("");
  };

  const handleAddSport = (sport) => {
    if (formData.sports.includes(sport)) return;
    setFormData({ ...formData, sports: [...formData.sports, sport] });
    setSportQuery("");
  };

  const handleRemoveSport = (sport) => {
    setFormData({ ...formData, sports: formData.sports.filter(item => item !== sport) });
  };

  const filteredSports = sportOptions.filter(sport =>
    sport.toLowerCase().includes(sportQuery.toLowerCase())
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    if (!isLogin && formData.role === "athlete" && formData.sports.length === 0) {
      toast({ title: "Select a sport", description: "Please add a sport.", variant: "destructive" });
      setLoading(false);
      return;
    }
    try {
      const endpoint = isLogin ? "/auth/login" : "/auth/register";
      const payload = isLogin ? { username: formData.username, password: formData.password } : formData;
      const response = await axios.post(`${API}${endpoint}`, payload);
      login(response.data);
      toast({ title: isLogin ? "Welcome back!" : "Account created successfully!" });
      navigate("/feed");
    } catch (error) {
      toast({ title: "Error", description: error.response?.data?.detail || "Something went wrong", variant: "destructive" });
      seterrorMsg("Invalid username or password.");
    } finally {
      setLoading(false);
    }
  };

  const toggleAuthMode = () => {
    seterrorMsg(null);
    setIsLogin(!isLogin);
  };

  // Animation Variants
  const containerVariants = {
    hidden: { opacity: 0, scale: 0.95 },
    visible: {
      opacity: 1,
      scale: 1,
      transition: {
        type: "spring",
        stiffness: 100,
        damping: 20
      }
    }
  };

  const floatAnimation = {
    y: [0, -10, 0],
    transition: {
      duration: 4,
      repeat: Infinity,
      ease: "easeInOut"
    }
  };

  const floatAnimationDelayed = {
    y: [0, -15, 0],
    transition: {
      duration: 5,
      repeat: Infinity,
      ease: "easeInOut",
      delay: 1
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 font-sans selection:bg-purple-500/30 text-slate-100 p-4 pt-24 relative overflow-hidden">
      {/* Animated Background - Lively, pulsing */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-slate-950"></div>
        <motion.div
          animate={{ scale: [1, 1.1, 1], opacity: [0.3, 0.5, 0.3] }}
          transition={{ duration: 8, repeat: Infinity }}
          className="absolute top-[-10%] left-[-10%] w-[600px] h-[600px] bg-purple-600/20 rounded-full blur-[100px]"
        />
        <motion.div
          animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.5, 0.3] }}
          transition={{ duration: 10, repeat: Infinity, delay: 1 }}
          className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-indigo-600/20 rounded-full blur-[100px]"
        />
      </div>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="w-full max-w-4xl grid md:grid-cols-2 gap-0 bg-slate-900/40 backdrop-blur-xl border border-slate-800 rounded-3xl shadow-2xl overflow-hidden relative z-10"
      >

        {/* Left Panel - Visuals with Float Animations */}
        <div className="hidden md:flex flex-col justify-between p-10 bg-gradient-to-br from-purple-900/40 to-indigo-900/40 relative overflow-hidden group">
          <div className="absolute inset-0 bg-grid-white/[0.05] group-hover:bg-grid-white/[0.1] transition-all duration-500"></div>
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            <motion.div
              whileHover={{ scale: 1.05 }}
              className="inline-flex items-center space-x-2 bg-white/10 backdrop-blur-md px-4 py-2 rounded-full mb-6 border border-white/10 cursor-default"
            >
              <Trophy className="h-4 w-4 text-amber-400" />
              <span className="text-sm font-medium text-white">Join India's Sports Revolution</span>
            </motion.div>
            <h1 className="text-4xl font-bold text-white mb-4 leading-tight">
              {isLogin ? "Welcome Back to the Arena!" : "Start Your Journey Today"}
            </h1>
            <p className="text-slate-300 text-lg">
              {isLogin ? "Reconnect with your community, track stats, and explore new opportunities." : "Create your profile to get discovered, connect with mentors, and verify your achievements."}
            </p>
          </motion.div>

          <div className="relative h-64">
            {/* Float Card 1 */}
            <motion.div
              animate={floatAnimation}
              whileHover={{ scale: 1.05, rotate: -2, zIndex: 20 }}
              className="absolute right-0 bottom-20 p-4 bg-slate-900/90 backdrop-blur-md border border-slate-700 rounded-xl shadow-xl w-64 transform rotate-[-5deg] cursor-pointer"
            >
              <div className="flex items-center space-x-3 mb-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/30">
                  <Target size={16} className="text-white" />
                </div>
                <div>
                  <div className="text-xs text-slate-400">New Opportunity</div>
                  <div className="text-sm font-bold text-white">Pro Scout Interest</div>
                </div>
              </div>
            </motion.div>

            {/* Float Card 2 */}
            <motion.div
              animate={floatAnimationDelayed}
              whileHover={{ scale: 1.05, rotate: 2, zIndex: 20 }}
              className="absolute left-4 bottom-4 p-4 bg-slate-900/90 backdrop-blur-md border border-slate-700 rounded-xl shadow-xl w-64 transform rotate-[3deg] cursor-pointer"
            >
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-purple-500/30">
                  <Trophy size={16} className="text-white" />
                </div>
                <div>
                  <div className="text-xs text-slate-400">Achievement Unlocked</div>
                  <div className="text-sm font-bold text-white">District Champion</div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Right Panel - Form with Pop Effects */}
        <div className="p-8 md:p-10 bg-slate-950/50 relative">
          <div className="text-center mb-8 md:hidden">
            <h2 className="text-2xl font-bold text-white mb-2">Khel Bhoomi</h2>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={isLogin ? "login" : "register"}
              initial={{ opacity: 0, x: 20, skewX: -2 }}
              animate={{ opacity: 1, x: 0, skewX: 0 }}
              exit={{ opacity: 0, x: -20, skewX: 2 }}
              transition={{ type: "spring", stiffness: 200, damping: 25 }}
            >
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-white mb-2">{isLogin ? "Sign In" : "Create Account"}</h2>
                <motion.div
                  layoutId="active-pill"
                  className="h-1 w-12 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full"
                />
              </div>

              {/* Quick Demo Login (Only on Login) */}
              {isLogin && (
                <div className="mb-6 grid grid-cols-3 gap-2">
                  {[
                    { user: "demo_athlete", label: "Athlete", icon: User },
                    { user: "demo_scout", label: "Scout", icon: Target },
                    { user: "demo_fan", label: "Fan", icon: Trophy }
                  ].map(demo => (
                    <motion.button
                      key={demo.user}
                      type="button"
                      whileHover={{ scale: 1.05, backgroundColor: "rgba(30, 41, 59, 1)" }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => fillDemoCredentials(demo.user, "demo123")}
                      className="p-2 bg-slate-900/50 border border-slate-800 rounded-lg transition-all flex flex-col items-center justify-center text-xs text-slate-400"
                    >
                      <demo.icon className="w-4 h-4 mb-1 text-purple-500" />
                      {demo.label}
                    </motion.button>
                  ))}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1">
                  <Label className="text-slate-400 text-xs uppercase tracking-wider">Username</Label>
                  <motion.div className="relative" whileFocus={{ scale: 1.02 }}>
                    <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                    <Input
                      className="pl-9 bg-slate-900/50 border-slate-800 text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300"
                      placeholder="Enter username"
                      value={formData.username}
                      onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    />
                  </motion.div>
                </div>

                {!isLogin && (
                  <>
                    <div className="space-y-1">
                      <Label className="text-slate-400 text-xs uppercase tracking-wider">Email</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                        <Input
                          type="email"
                          className="pl-9 bg-slate-900/50 border-slate-800 text-white focus:ring-2 focus:ring-purple-500/50 focus:border-transparent transition-all"
                          placeholder="Enter email"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <Label className="text-slate-400 text-xs uppercase tracking-wider">Full Name</Label>
                        <Input
                          className="bg-slate-900/50 border-slate-800 text-white focus:ring-2 focus:ring-purple-500/50 transition-all"
                          placeholder="John Doe"
                          value={formData.full_name}
                          onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-slate-400 text-xs uppercase tracking-wider">DOB</Label>
                        <div className="relative">
                          <Calendar className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                          <Input
                            type="date"
                            className="pl-9 bg-slate-900/50 border-slate-800 text-white focus:ring-2 focus:ring-purple-500/50 transition-all"
                            value={formData.date_of_birth}
                            onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-slate-400 text-xs uppercase tracking-wider">Role</Label>
                      <Select value={formData.role} onValueChange={handleRoleChange}>
                        <SelectTrigger className="bg-slate-900/50 border-slate-800 text-white focus:ring-2 focus:ring-purple-500/50 transition-all">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-slate-900 border-slate-800 text-white">
                          <SelectItem value="athlete">Athlete</SelectItem>
                          <SelectItem value="scout">Scout</SelectItem>
                          <SelectItem value="fan">Sports Fan</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {formData.role === "athlete" && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        className="space-y-2 p-3 bg-slate-900/30 rounded-lg border border-slate-800/50"
                      >
                        <Label className="text-purple-400 text-xs uppercase tracking-wider font-bold">Select Sports</Label>
                        <div className="relative">
                          <Input
                            className="bg-slate-900 border-slate-700 text-white text-sm h-9 focus:ring-2 focus:ring-purple-500/50 transition-all"
                            placeholder="Search sport..."
                            value={sportQuery}
                            onChange={(e) => setSportQuery(e.target.value)}
                          />
                          {sportQuery && (
                            <div className="absolute z-50 mt-1 w-full bg-slate-800 border border-slate-700 rounded-lg shadow-xl max-h-32 overflow-y-auto">
                              {filteredSports.map(s => (
                                <div key={s} onClick={() => handleAddSport(s)} className="px-3 py-2 hover:bg-slate-700 cursor-pointer text-sm text-slate-200">
                                  {s}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {formData.sports.map(s => (
                            <motion.span
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              key={s}
                              className="inline-flex items-center px-2 py-1 bg-purple-500/20 text-purple-300 text-xs rounded-full border border-purple-500/30"
                            >
                              {s} <button type="button" onClick={() => handleRemoveSport(s)} className="ml-1 hover:text-white">×</button>
                            </motion.span>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </>
                )}

                <div className="space-y-1">
                  <Label className="text-slate-400 text-xs uppercase tracking-wider">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                    <Input
                      type="password"
                      className="pl-9 bg-slate-900/50 border-slate-800 text-white focus:ring-2 focus:ring-purple-500 transition-all duration-300"
                      placeholder="••••••••"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    />
                  </div>
                </div>

                {errorMsg && <div className="text-red-400 text-sm bg-red-500/10 p-2 rounded border border-red-500/20">{errorMsg}</div>}

                <motion.div
                  whileHover={{ scale: 1.02, skewX: -2 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white h-11 rounded-xl shadow-lg shadow-purple-500/20 transition-all"
                  >
                    {loading ? <span className="animate-pulse">Processing...</span> : (
                      <span className="flex items-center justify-center font-bold">
                        {isLogin ? "Sign In" : "Create Account"} <ArrowRight className="ml-2 w-4 h-4" />
                      </span>
                    )}
                  </Button>
                </motion.div>
              </form>

              <div className="mt-6 text-center">
                <p className="text-slate-500 text-sm">
                  {isLogin ? "New to Khel Bhoomi? " : "Already have an account? "}
                  <button onClick={toggleAuthMode} className="text-purple-400 hover:text-purple-300 font-semibold hover:underline transition-all">
                    {isLogin ? "Create Account" : "Sign In"}
                  </button>
                </p>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
};

export default AuthPage;
