import React from "react";
import { Avatar, AvatarFallback } from "../ui/avatar";
import { Card, CardContent } from "../ui/card";
import { Button } from "../ui/button";
import { TrendingUp, Users, MoreHorizontal } from "lucide-react";

const SidebarRight = () => {
  const trendingTopics = [
    { tag: "CricketWorldCup", count: "125k posts" },
    { tag: "KhelBhoomiFinals", count: "85k posts" },
    { tag: "AthleteLife", count: "50k posts" },
    { tag: "ScoutingDay", count: "32k posts" },
  ];

  const suggestedUsers = [
    { name: "Rahul Dravid Academy", role: "Academy", initial: "R" },
    { name: "Mumbai Indians Scout", role: "Scout", initial: "M" },
    { name: "Pro Kabaddi Club", role: "Club", initial: "P" },
  ];

  return (
    <div className="sticky top-24 w-full space-y-6">
      <Card className="bg-black/40 backdrop-blur-md border border-emerald-500/20 shadow-lg">
        <CardContent className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-5 h-5 text-emerald-400" />
            <h3 className="font-bold text-lg  text-emerald-50">Trending Now</h3>
          </div>
          <div className="space-y-4">
            {trendingTopics.map((topic, i) => (
              <div
                key={i}
                className="flex justify-between items-start cursor-pointer hover:bg-muted/10 p-2 rounded-lg transition-colors"
              >
                <div>
                  <div className="font-semibold text-white text-sm">
                    #{topic.tag}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {topic.count}
                  </div>
                </div>
                <MoreHorizontal className="w-4 h-4 text-muted-foreground" />
              </div>
            ))}
          </div>
          <Button
            variant="link"
            className="text-emerald-400 w-full mt-2 hover:text-emerald-300"
          >
            Show more
          </Button>
        </CardContent>
      </Card>

      <Card className="bg-black/40 backdrop-blur-md border border-emerald-500/20 shadow-lg">
        <CardContent className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-5 h-5 text-emerald-400" />
            <h3 className="font-bold text-lg text-emerald-50">Who to follow</h3>
          </div>
          <div className="space-y-4">
            {suggestedUsers.map((user, i) => (
              <div key={i} className="flex items-center gap-3">
                <Avatar className="h-10 w-10">
                  <AvatarFallback className="bg-secondary text-secondary-foreground">
                    {user.initial}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 overflow-hidden">
                  <div className="font-semibold text-white text-sm truncate">
                    {user.name}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {user.role}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 px-2 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20 hover:text-emerald-300 bg-transparent"
                >
                  Follow
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      <div className="text-xs text-muted-foreground text-center px-4">
        <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 mb-2">
          <span>About</span>
          <span>Accessibility</span>
          <span>Help Center</span>
          <span>Privacy & Terms</span>
          <span>Advertising</span>
        </div>
        <p>© 2024 KhelBhoomi Corporation</p>
      </div>
    </div>
  );
};

export default SidebarRight;
