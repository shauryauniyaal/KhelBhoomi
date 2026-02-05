import React, { useState, useEffect } from "react";
import axios from "axios";
import { API } from "../../lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Avatar, AvatarFallback } from "../ui/avatar";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Search, TrendingUp, Users, Star } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import BackgroundEffect from "../shared/BackgroundEffect";

const ExplorePage = () => {
  const [trendingUsers, setTrendingUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const searchUsers = async () => {
      if (!searchQuery.trim()) {
        setSearchResults([]);
        return;
      }
      try {
        const response = await axios.get(`${API}/users/search?q=${searchQuery}`);
        setSearchResults(response.data);
      } catch (error) {
        console.error("Error searching users:", error);
      }
    };

    const timeoutId = setTimeout(() => {
      searchUsers();
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  useEffect(() => {
    const fetchTrending = async () => {
      try {
        const response = await axios.get(`${API}/users/trending`);
        setTrendingUsers(response.data);
      } catch (error) {
        console.error("Error fetching trending users:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchTrending();
  }, []);

  return (
    <div className="min-h-screen bg-black pt-28 pb-10 relative overflow-hidden text-slate-200">
      <BackgroundEffect />
      <div className="container mx-auto px-4 relative z-10 max-w-4xl space-y-8">

        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-emerald-500 h-5 w-5" />
          <Input
            placeholder="Search for athletes, scouts, or tournaments..."
            className="pl-10 h-14 text-lg bg-black/40 backdrop-blur-md border-emerald-500/30 focus:border-emerald-500 focus:ring-emerald-500/50 text-white rounded-2xl shadow-lg shadow-emerald-500/10 placeholder:text-slate-500"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchResults.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute top-full left-0 right-0 mt-2 bg-slate-900/95 backdrop-blur-xl rounded-xl shadow-2xl border border-emerald-500/20 z-50 overflow-hidden max-h-96 overflow-y-auto block"
            >
              {searchResults.map((user) => (
                <div
                  key={user._id}
                  className="flex items-center p-3 hover:bg-emerald-500/10 cursor-pointer transition-colors border-b border-slate-800 last:border-0"
                  onClick={() => navigate(`/${user.username}`)}
                >
                  <Avatar className="h-10 w-10 mr-3 border border-emerald-500/30">
                    {user?.profile_image || user?.avatar ? (
                      <img src={user.profile_image || user.avatar} alt="Profile" className="h-full w-full object-cover" />
                    ) : null}
                    <AvatarFallback className="bg-emerald-950 text-emerald-400">
                      {user.full_name ? user.full_name[0] : "?"}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="font-medium text-white">{user.full_name}</div>
                    <div className="text-xs text-slate-400">
                      @{user.username} • <span className="capitalize">{user.role}</span>
                    </div>
                  </div>
                </div>
              ))}
            </motion.div>
          )}
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Trending Athletes */}
          <Card className="bg-black/40 backdrop-blur-md border border-emerald-500/20 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2 text-emerald-400">
                <TrendingUp className="h-5 w-5" />
                <span>Trending Athletes</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {trendingUsers.map((user) => (
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  key={user._id}
                  className="flex items-center justify-between p-3 bg-slate-900/50 rounded-xl hover:bg-slate-800/80 transition-colors cursor-pointer border border-slate-800/50 hover:border-emerald-500/30"
                  onClick={() => navigate(`/${user.username}`)}
                >
                  <div className="flex items-center space-x-3">
                    <Avatar>
                      {user?.profile_image || user?.avatar ? (
                        <img src={user.profile_image || user.avatar} alt="Profile" className="h-full w-full object-cover" />
                      ) : null}
                      <AvatarFallback className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white">
                        {user.full_name[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="font-semibold text-slate-200">
                        {user.full_name}
                      </div>
                      <div className="text-xs text-slate-500">
                        @{user.username} • {user.sports_interests?.[0] || user.role}
                      </div>
                    </div>
                  </div>
                  <Badge
                    variant="secondary"
                    className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                  >
                    {user.followers?.length || 0} followers
                  </Badge>
                </motion.div>
              ))}
            </CardContent>
          </Card>

          {/* Featured Tournaments */}
          <Card className="bg-black/40 backdrop-blur-md border border-emerald-500/20 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2 text-indigo-400">
                <Star className="h-5 w-5" />
                <span>Featured Tournaments</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 bg-gradient-to-r from-purple-900/50 to-indigo-900/50 rounded-xl border border-indigo-500/30 text-white relative overflow-hidden group">
                <div className="absolute inset-0 bg-indigo-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="font-bold text-lg mb-1 relative z-10">
                  State Cricket Championship
                </div>
                <div className="text-indigo-200 text-sm mb-3 relative z-10">
                  Mumbai • Starting next week
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  className="w-full bg-white/10 hover:bg-white/20 text-white border-0 backdrop-blur-sm"
                >
                  View Details
                </Button>
              </div>
              <div className="p-4 bg-slate-900/50 rounded-xl border border-slate-800 hover:border-emerald-500/30 transition-colors">
                <div className="font-bold text-slate-200 mb-1">
                  Inter-College Football Cup
                </div>
                <div className="text-slate-500 text-sm mb-3">
                  Delhi • Registration open
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10 bg-transparent"
                >
                  Register Now
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Suggested For You */}
        <Card className="bg-black/40 backdrop-blur-md border border-emerald-500/20 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-slate-200">
              <Users className="h-5 w-5" />
              <span>Suggested for you</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <motion.div
                  whileHover={{ y: -5 }}
                  key={i}
                  className="text-center p-4 bg-slate-900/50 rounded-xl hover:bg-slate-800 transition-colors border border-slate-800"
                >
                  <Avatar className="w-16 h-16 mx-auto mb-3 border-2 border-slate-700">
                    <AvatarFallback className="bg-slate-800 text-slate-400">
                      U{i}
                    </AvatarFallback>
                  </Avatar>
                  <div className="font-medium text-slate-200 mb-1">User {i}</div>
                  <div className="text-xs text-slate-500 mb-3">Athlete</div>
                  <Button
                    size="sm"
                    className="w-full bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600/40 border border-emerald-600/30"
                  >
                    Follow
                  </Button>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ExplorePage;
