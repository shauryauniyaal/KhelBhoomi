import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../../context/AuthContext";
import { Button } from "../ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { Badge } from "../ui/badge";
import { Input } from "../ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../ui/dialog";
import { ScrollArea } from "../ui/scroll-area";
import { MessageCircle, Camera, Send, Plus, Search, ArrowLeft, UserPlus, MoreVertical } from "lucide-react";
import { API } from "../../lib/api";
import { formatDistanceToNow } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../ui/tabs";

const MessagesPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [conversations, setConversations] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState("");
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isNewChatOpen, setIsNewChatOpen] = useState(false);
  const messagesEndRef = useRef(null);
  const [activeTab, setActiveTab] = useState("primary"); // primary, requests

  useEffect(() => {
    fetchConversations();
    if (location.state?.startChatWith) {
      startNewChat(location.state.startChatWith);
      window.history.replaceState({}, document.title);
    }
  }, []);

  useEffect(() => {
    if (selectedChat) {
      fetchMessages(selectedChat._id);
      const interval = setInterval(() => {
        fetchMessages(selectedChat._id);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [selectedChat]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchConversations = async () => {
    try {
      const res = await axios.get(`${API}/messages/conversations`);
      setConversations(res.data);
      setLoading(false);
    } catch (err) {
      console.error("Error fetching conversations:", err);
      setLoading(false);
    }
  };

  const fetchMessages = async (userId) => {
    try {
      const res = await axios.get(`${API}/messages/${userId}`);
      setMessages(res.data);
    } catch (err) {
      console.error("Error fetching messages:", err);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageText.trim() || !selectedChat) return;

    try {
      const res = await axios.post(`${API}/messages`, {
        recipientId: selectedChat._id,
        text: messageText,
      });
      setMessages([...messages, res.data]);
      setMessageText("");
      fetchConversations();
    } catch (err) {
      console.error("Error sending message:", err);
    }
  };

  const handleSearchUsers = async (query) => {
    setSearchQuery(query);
    if (query.length > 2) {
      try {
        const res = await axios.get(`${API}/users/search?q=${query}`);
        setSearchResults(res.data);
      } catch (err) {
        console.error("Error searching users:", err);
      }
    } else {
      setSearchResults([]);
    }
  };

  const startNewChat = (user) => {
    setSelectedChat(user);
    setIsNewChatOpen(false);
    setSearchQuery("");
    setSearchResults([]);
  };

  const getInitials = (name) => {
    return (name || "")
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase() || "?";
  };

  const getName = (u) => u.name || u.full_name || "User";

  return (
    <div className="h-screen bg-black flex overflow-hidden pt-20">
      {/* Sidebar */}
      <div className={`${selectedChat ? 'hidden md:flex' : 'flex'} w-full md:w-80 bg-slate-900 border-r border-slate-800 flex-col h-full`}>
        <div className="p-4 border-b border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-slate-100">Messages</h1>
            <Dialog open={isNewChatOpen} onOpenChange={setIsNewChatOpen}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10">
                  <Plus className="h-6 w-6" />
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-slate-900 border-slate-800 text-slate-100">
                <DialogHeader>
                  <DialogTitle>New Message</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <Input
                    placeholder="Search users..."
                    value={searchQuery}
                    onChange={(e) => handleSearchUsers(e.target.value)}
                    className="bg-slate-800 border-slate-700 text-slate-100 focus:ring-emerald-500/50"
                  />
                  <ScrollArea className="h-[300px]">
                    {searchResults.map((user) => (
                      <div
                        key={user._id}
                        className="flex items-center gap-3 p-3 hover:bg-slate-800 rounded-lg cursor-pointer transition-colors"
                        onClick={() => startNewChat(user)}
                      >
                        <Avatar>
                          <AvatarImage src={user.avatar} />
                          <AvatarFallback className="bg-slate-700 text-slate-300">{getInitials(getName(user))}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-slate-200">{getName(user)}</p>
                          <p className="text-sm text-slate-500 capitalize">{user.role}</p>
                        </div>
                      </div>
                    ))}
                  </ScrollArea>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-500" />
            <Input
              placeholder="Search..."
              className="pl-10 bg-slate-800/50 border-slate-700 text-slate-200 focus:ring-emerald-500/50 rounded-xl"
            />
          </div>

          <Tabs defaultValue="primary" className="w-full" onValueChange={setActiveTab}>
            <TabsList className="w-full bg-slate-800/50 grid grid-cols-2">
              <TabsTrigger value="primary" className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white text-slate-400">Primary</TabsTrigger>
              <TabsTrigger value="requests" className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white text-slate-400">
                Requests <Badge className="ml-2 bg-slate-700 text-xs h-5 px-1">0</Badge>
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-2 space-y-1">
            {activeTab === 'requests' && (
              <div className="p-8 text-center text-slate-500 flex flex-col items-center">
                <UserPlus className="h-10 w-10 mb-2 opacity-20" />
                <p>No message requests</p>
              </div>
            )}
            {activeTab === 'primary' && conversations.map((conv) => (
              <motion.div
                layout
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                key={conv.partner._id}
                onClick={() => setSelectedChat(conv.partner)}
                className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all border border-transparent ${selectedChat?._id === conv.partner._id
                    ? "bg-emerald-500/10 border-emerald-500/20 shadow-[0_0_15px_-3px_rgba(16,185,129,0.1)]"
                    : "hover:bg-slate-800/50 hover:border-slate-800"
                  }`}
              >
                <div className="relative">
                  <Avatar className="h-12 w-12 border-2 border-slate-800">
                    <AvatarImage src={conv.partner.avatar} />
                    <AvatarFallback className="bg-slate-700 text-slate-300 font-bold">{getInitials(getName(conv.partner))}</AvatarFallback>
                  </Avatar>
                  {/* Status Indicator Mockup */}
                  <span className="absolute bottom-0 right-0 h-3 w-3 bg-emerald-500 rounded-full border-2 border-slate-900"></span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start">
                    <h3 className={`font-semibold truncate text-base ${selectedChat?._id === conv.partner._id ? 'text-emerald-400' : 'text-slate-200'}`}>
                      {getName(conv.partner)}
                    </h3>
                    <span className="text-[10px] text-slate-500 whitespace-nowrap ml-2">
                      {conv.lastMessage.createdAt && formatDistanceToNow(new Date(conv.lastMessage.createdAt), { addSuffix: false }).replace('about ', '')}
                    </span>
                  </div>
                  <p className={`text-sm truncate mt-0.5 ${!conv.lastMessage.read && conv.lastMessage.sender !== user.id ? 'font-bold text-white' : 'text-slate-500'}`}>
                    {conv.lastMessage.sender === user.id ? 'You: ' : ''}{conv.lastMessage.text}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Chat Area */}
      {selectedChat ? (
        <div className={`${selectedChat ? 'flex' : 'hidden md:flex'} flex-1 flex-col h-full bg-slate-950 relative`}>
          {/* Wallpaper Effect */}
          <div className="absolute inset-0 opacity-5 pointer-events-none bg-[radial-gradient(#10b981_1px,transparent_1px)] [background-size:20px_20px]"></div>

          {/* Chat Header */}
          <div className="p-3 px-6 bg-slate-900/80 backdrop-blur-md border-b border-slate-800 flex items-center justify-between z-10 sticky top-0">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" className="md:hidden text-slate-400 hover:bg-slate-800 hover:text-white" onClick={() => setSelectedChat(null)}>
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <Avatar className="h-10 w-10 border border-emerald-500/20">
                <AvatarImage src={selectedChat.avatar} />
                <AvatarFallback className="bg-slate-800 text-emerald-400">{getInitials(getName(selectedChat))}</AvatarFallback>
              </Avatar>
              <div>
                <h2 className="font-bold text-slate-100 flex items-center gap-2">
                  {getName(selectedChat)}
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                </h2>
                <p className="text-xs text-emerald-400/80 capitalize font-medium">{selectedChat.role || 'Online'}</p>
              </div>
            </div>
            <Button variant="ghost" size="icon" className="text-slate-500 hover:text-white">
              <MoreVertical className="h-5 w-5" />
            </Button>
          </div>

          {/* Messages */}
          <ScrollArea className="flex-1 p-4 md:p-6 z-0">
            <div className="space-y-6 max-w-4xl mx-auto">
              {messages.map((msg, index) => {
                const isOwn = msg.sender._id === user.id || msg.sender === user.id;
                return (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.3 }}
                    key={msg._id || index}
                    className={`flex ${isOwn ? "justify-end" : "justify-start"}`}
                  >
                    {!isOwn && (
                      <Avatar className="h-8 w-8 mr-2 mt-1 hidden md:block opacity-50">
                        <AvatarFallback className="text-[10px] bg-slate-800 text-slate-400">{getInitials(getName(selectedChat))}</AvatarFallback>
                      </Avatar>
                    )}
                    <div
                      className={`max-w-[75%] md:max-w-[60%] p-3 px-4 rounded-2xl shadow-sm ${isOwn
                          ? "bg-gradient-to-br from-emerald-600 to-green-700 text-white rounded-tr-sm"
                          : "bg-slate-800 border border-slate-700 text-slate-200 rounded-tl-sm"
                        }`}
                    >
                      <p className="leading-relaxed text-[15px]">{msg.text}</p>
                      <p className={`text-[10px] mt-1.5 flex justify-end opacity-70 font-medium ${isOwn ? "text-emerald-100" : "text-slate-400"}`}>
                        {formatDistanceToNow(new Date(msg.createdAt), { addSuffix: true })}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          {/* Input Area */}
          <div className="p-4 bg-slate-900 border-t border-slate-800 z-10">
            <div className="max-w-4xl mx-auto">
              <form onSubmit={handleSendMessage} className="flex gap-3 items-end">
                <Input
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:ring-emerald-500/50 min-h-[50px] py-3 rounded-xl"
                />
                <Button
                  type="submit"
                  disabled={!messageText.trim()}
                  className="h-[50px] w-[50px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/20"
                >
                  <Send className="h-5 w-5 ml-0.5" />
                </Button>
              </form>
            </div>
          </div>
        </div>
      ) : (
        <div className="hidden md:flex flex-1 items-center justify-center text-slate-500 flex-col gap-6 bg-slate-950 p-8 text-center">
          <div className="relative">
            <div className="h-24 w-24 rounded-full bg-slate-900 flex items-center justify-center animate-pulse">
              <MessageCircle className="h-12 w-12 text-slate-700" />
            </div>
            <div className="absolute -bottom-2 -right-2 bg-emerald-500 p-2 rounded-full text-slate-900">
              <Plus className="h-4 w-4" />
            </div>
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-300 mb-2">Your Messages</h3>
            <p className="max-w-xs mx-auto text-slate-500">Select a conversation from the sidebar or start a new chat to connect with other athletes.</p>
          </div>
          <Button onClick={() => setIsNewChatOpen(true)} variant="outline" className="border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10">
            Start New Conversation
          </Button>
        </div>
      )}
    </div>
  );
};

export default MessagesPage;
