import React from "react";
import { Link } from "react-router-dom";
import { Avatar, AvatarFallback } from "../ui/avatar";
import { Card, CardContent } from "../ui/card";
import { Trophy, Award, Users, Bookmark, Calendar, Target } from "lucide-react";

const SidebarLeft = ({ user }) => {
  const menuItems = [
    {
      icon: <Trophy className="w-5 h-5 text-emerald-400" />,
      label: "Tournaments",
      path: "/tournaments",
    },
    {
      icon: <Award className="w-5 h-5 text-green-400" />,
      label: "Achievements",
      path: "/achievements",
    },
    {
      icon: <Users className="w-5 h-5 text-teal-400" />,
      label: "Find Scouts",
      path: "/explore",
    },
    {
      icon: <Bookmark className="w-5 h-5 text-emerald-300" />,
      label: "Saved Items",
      path: "/saved",
    },
    {
      icon: <Calendar className="w-5 h-5 text-green-300" />,
      label: "Events",
      path: "/events",
    },
  ];

  return (
    <div className="sticky top-24 w-full space-y-6">
      <Card className="bg-black/40 backdrop-blur-md border border-emerald-500/20 shadow-lg overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-emerald-900/40 via-green-900/40 to-teal-900/40" />
        <CardContent className="pt-0 relative px-6 pb-6">
          <Avatar className="w-20 h-20 border-4 border-black absolute -top-10 ring-2 ring-emerald-500/50 bg-slate-900">
            {user?.profile_image || user?.avatar ? (
              <img
                src={user.profile_image ? user.profile_image : user.avatar}
                alt="Profile"
                className="w-full h-full object-cover"
              />
            ) : (
              <AvatarFallback className="bg-emerald-950 text-emerald-400 text-xl font-bold">
                {user?.full_name?.charAt(0) || user?.username?.charAt(0)}
              </AvatarFallback>
            )}
          </Avatar>
          <div className="pt-10">
            <h3 className="text-xl text-white font-bold truncate">
              {user?.full_name}
            </h3>
            <h4 className="text-md font-light text-white truncate">
              @{user?.username}
            </h4>
            <p className="text-sm text-gray-400 capitalize flex items-center gap-1">
              {user?.role === "athlete" && (
                <Award className="w-3 h-3 text-emerald-400" />
              )}
              {user?.role === "scout" && (
                <Target className="w-3 h-3 text-blue-400" />
              )}
              {user?.role}
            </p>
            <div className="flex gap-4 mt-4 pt-4 border-t border-border/50">
              <div className="text-center flex-1">
                <div className="text-lg text-white font-bold">245</div>
                <div className="text-xs text-muted-foreground">Following</div>
              </div>
              <div className="text-center flex-1">
                <div className="text-lg text-white font-bold">
                  {user?.followers?.length}
                </div>
                <div className="text-xs text-muted-foreground">Followers</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-black/40 backdrop-blur-md border border-emerald-500/20 shadow-lg p-2">
        {menuItems.map((item, index) => (
          <Link
            key={index}
            to={item.path}
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-gray-400 hover:bg-emerald-500/10 hover:text-emerald-400 transition-all duration-200"
          >
            {item.icon}
            {item.label}
          </Link>
        ))}
      </Card>
    </div>
  );
};

export default SidebarLeft;
