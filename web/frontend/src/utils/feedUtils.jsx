import React from "react";
import { API } from "../lib/api";
import { Award, Target, Heart } from "lucide-react";

export const resolveMediaUrl = (url) => {
  if (!url) return url;
  const low = String(url);
  if (
    low.startsWith("http") ||
    low.startsWith("blob:") ||
    low.startsWith("data:")
  )
    return url;
  return `${API.replace("/api", "")}${url}`;
};

export const getRoleColor = (role) => {
  switch (role) {
    case "athlete":
      return "bg-blue-100 text-blue-700 border-blue-200";
    case "scout":
      return "bg-green-100 text-green-700 border-green-200";
    case "fan":
      return "bg-purple-100 text-purple-700 border-purple-200";
    default:
      return "bg-gray-100 text-gray-700 border-gray-200";
  }
};

export const getRoleIcon = (role) => {
  switch (role) {
    case "athlete":
      return <Award className="h-3 w-3" />;
    case "scout":
      return <Target className="h-3 w-3" />;
    case "fan":
      return <Heart className="h-3 w-3" />;
    default:
      return null;
  }
};
