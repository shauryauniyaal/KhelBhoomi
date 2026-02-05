import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Button } from "../ui/button";
import { Avatar, AvatarFallback } from "../ui/avatar";
import { Trophy, Search, Bell, MessageCircle, User, Video, Menu, X, LogOut, Settings } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";

const Header = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const goToProfileDashboard = () => {
    if (!user?.username) return;
    navigate(`/dashboard?tab=profile`);
  };

  const navLinks = [
    { name: "Features", path: "/features#features" },
    { name: "About", path: "/about#about" },
    { name: "Announcements", path: "/announcements" },
  ];

  const authLinks = [
    { name: "Feed", path: "/feed" },
    { name: "Reels", path: "/reels" },
    { name: "Explore", path: "/explore" },
    { name: "Tournaments", path: "/tournaments" },
  ];

  const handleLogout = () => {
    logout();
    navigate("/auth");
  };

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled
        ? "bg-slate-950/80 backdrop-blur-md border-b border-slate-800/50 shadow-lg shadow-emerald-500/5"
        : "bg-transparent border-b border-white/5"
        }`}
    >
      <div className="container mx-auto px-6 h-20 flex items-center justify-between">
        {/* Logo */}
        <div
          className="flex items-center space-x-3 cursor-pointer group"
          onClick={() => user ? navigate("/feed") : navigate("/")}
        >
          <div className="relative p-2 rounded-xl bg-gradient-to-br from-emerald-600 to-green-600 shadow-lg shadow-emerald-500/20 group-hover:shadow-emerald-500/40 transition-shadow">
            <Trophy className="h-6 w-6 text-white" />
            <div className="absolute inset-0 bg-white/20 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight text-white group-hover:text-emerald-300 transition-colors">
              Khel Bhoomi
            </h1>
          </div>
        </div>

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center space-x-1">
          {navLinks.map((link) => (
            <Button
              key={link.name}
              variant="ghost"
              onClick={() => navigate(link.path)}
              className="text-slate-300 hover:text-white hover:bg-white/5"
            >
              {link.name}
            </Button>
          ))}

          {user && (
            <div className="h-6 w-px bg-slate-800 mx-2"></div>
          )}

          {user && authLinks.map((link) => (
            <Button
              key={link.name}
              variant="ghost"
              onClick={() => navigate(link.path)}
              className="text-slate-300 hover:text-white hover:bg-white/5"
            >
              {link.name}
            </Button>
          ))}
        </div>

        {/* Right Actions */}
        <div className="flex items-center space-x-4">
          {user ? (
            <>
              <div className="hidden md:flex items-center space-x-2">
                {user?.role === "athlete" && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => navigate("/upload/video")}
                    className="text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10"
                  >
                    <Video className="h-5 w-5" />
                  </Button>
                )}
                <Button variant="ghost" size="icon" className="text-slate-400 hover:text-white hover:bg-white/5">
                  <Search className="h-5 w-5" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => navigate("/messages")} className="text-slate-400 hover:text-white hover:bg-white/5">
                  <MessageCircle className="h-5 w-5" />
                </Button>
                <Button variant="ghost" size="icon" className="text-slate-400 hover:text-white hover:bg-white/5">
                  <Bell className="h-5 w-5" />
                </Button>
              </div>

              {/* Profile Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <div
                    className="flex items-center space-x-3 pl-4 border-l border-slate-800 cursor-pointer group outline-none"
                  >
                    <Avatar className="h-9 w-9 ring-2 ring-emerald-500/20 group-hover:ring-emerald-500/50 transition-all">
                      {user?.profile_image || user?.avatar ? (
                        <img src={user.profile_image || user.avatar} alt="Profile" className="h-full w-full object-cover" />
                      ) : (
                        <AvatarFallback className="bg-gradient-to-br from-emerald-500 to-green-600 text-white font-bold text-xs">
                          {user?.username?.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      )}
                    </Avatar>
                    <div className="hidden lg:block text-left">
                      <div className="text-sm font-medium text-slate-200 group-hover:text-white transition-colors">
                        {user?.username}
                      </div>
                      <div className="text-[10px] uppercase tracking-wider text-emerald-400 font-semibold">
                        {user?.role}
                      </div>
                    </div>
                  </div>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 bg-slate-950 border-slate-800 text-slate-200">
                  <DropdownMenuLabel>My Account</DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-slate-800" />
                  <DropdownMenuItem
                    onClick={goToProfileDashboard}
                    className="cursor-pointer focus:bg-slate-900 focus:text-white"
                  >
                    <User className="mr-2 h-4 w-4" />
                    <span>Profile & Dashboard</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => navigate("/settings")}
                    className="cursor-pointer focus:bg-slate-900 focus:text-white"
                  >
                    <Settings className="mr-2 h-4 w-4" />
                    <span>Settings</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-slate-800" />
                  <DropdownMenuItem
                    onClick={handleLogout}
                    className="text-red-400 focus:bg-red-500/10 focus:text-red-300 cursor-pointer"
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

            </>
          ) : (
            <div className="hidden md:flex items-center space-x-3">
              <Button
                variant="ghost"
                onClick={() => navigate("/auth")}
                className="text-slate-300 hover:text-white hover:bg-white/5"
              >
                Login
              </Button>
              <Button
                onClick={() => navigate("/auth")}
                className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-500/20 border-0"
              >
                Join Now
              </Button>
            </div>
          )}

          {/* Mobile Menu Toggle */}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden text-slate-300"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X /> : <Menu />}
          </Button>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-slate-950 border-b border-slate-800 overflow-hidden"
          >
            <div className="px-6 py-4 space-y-2">
              {[...navLinks, ...(user ? authLinks : [])].map(link => (
                <Button
                  key={link.name}
                  variant="ghost"
                  className="w-full justify-start text-slate-300 hover:text-white hover:bg-white/5"
                  onClick={() => {
                    navigate(link.path);
                    setMobileMenuOpen(false);
                  }}
                >
                  {link.name}
                </Button>
              ))}
              {!user && (
                <div className="pt-4 flex flex-col space-y-2">
                  <Button variant="outline" className="w-full border-slate-700 text-slate-300" onClick={() => navigate("/auth")}>Login</Button>
                  <Button className="w-full bg-emerald-600" onClick={() => navigate("/auth")}>Join Now</Button>
                </div>
              )}
              {user && (
                <div className="pt-4 border-t border-slate-800 space-y-2">
                  <Button
                    variant="ghost"
                    className="w-full justify-start text-slate-300 hover:text-white"
                    onClick={() => {
                      goToProfileDashboard();
                      setMobileMenuOpen(false);
                    }}
                  >
                    <User className="mr-2 h-4 w-4" /> View Profile
                  </Button>
                  <Button
                    variant="ghost"
                    className="w-full justify-start text-red-500 hover:text-red-400 hover:bg-red-500/10"
                    onClick={() => {
                      logout();
                      navigate("/auth");
                    }}
                  >
                    <LogOut className="mr-2 h-4 w-4" /> Logout
                  </Button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>

  );
};

export default Header;
