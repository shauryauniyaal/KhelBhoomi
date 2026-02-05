import React, { useState, useEffect } from 'react';
import { API } from '../../lib/api';
import { Card, CardContent } from "../ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Button } from "../ui/button";
import { Loader2, ExternalLink, Calendar, RefreshCw, Megaphone } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const AnnouncementsPage = () => {
  const [data, setData] = useState({ items: [], months: [], selected_month: null, current_month_label: '' });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async (monthId = '') => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/announcements?month=${monthId}`);
      const json = await res.json();
      setData(json);
    } catch (error) {
      console.error("Failed to fetch announcements", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleMonthChange = (value) => {
    fetchData(value);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await fetch(`${API}/announcements/refresh`);
      await fetchData(data.selected_month);
    } catch (e) {
      console.error(e);
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-black via-slate-950 to-emerald-950/20 pt-28 pb-10 px-4 text-slate-200">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-800 pb-8">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-3 bg-emerald-500/10 rounded-xl">
                <Megaphone className="h-8 w-8 text-emerald-500" />
              </div>
              <h1 className="text-4xl font-bold text-white tracking-tight">Announcements</h1>
            </div>
            <p className="text-slate-400 mt-1 text-lg">
              {data.current_month_label || 'Latest Updates'} from Ministry of Youth Affairs & Sports
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button variant="outline" size="icon" onClick={handleRefresh} disabled={refreshing} className="border-slate-700 bg-slate-900 text-slate-300 hover:bg-emerald-500/10 hover:text-emerald-400 hover:border-emerald-500/50">
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            </Button>

            {data.months && data.months.length > 0 && (
              <Select value={data.selected_month || ''} onValueChange={handleMonthChange}>
                <SelectTrigger className="w-[200px] bg-slate-900 border-slate-700 text-slate-200 focus:ring-emerald-500/50">
                  <SelectValue placeholder="Select Month" />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-700 text-slate-200">
                  {data.months.map((m) => (
                    <SelectItem key={m.id} value={m.id} className="focus:bg-slate-800 focus:text-emerald-400">
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-10 w-10 animate-spin text-emerald-500" />
          </div>
        ) : (
          <div className="grid gap-4">
            <AnimatePresence>
              {data.items && data.items.length > 0 ? (
                data.items.map((item, index) => (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    key={index}
                  >
                    <Card className="bg-black/40 backdrop-blur-md border border-slate-800/50 hover:border-emerald-500/30 transition-all hover:bg-slate-900/60 overflow-hidden group">
                      <CardContent className="p-6">
                        <div className="flex justify-between items-start gap-4">
                          <div className="space-y-3">
                            <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500">
                              <div className="flex items-center gap-1.5 text-emerald-400/80 bg-emerald-500/5 px-2 py-1 rounded-md border border-emerald-500/10">
                                <Calendar className="h-3.5 w-3.5" />
                                <span className="font-medium">{item.date_raw}</span>
                              </div>
                              {item.category && (
                                <span className="px-2.5 py-1 rounded-md bg-blue-500/10 text-blue-400 text-xs font-medium border border-blue-500/20">
                                  {item.category}
                                </span>
                              )}
                            </div>
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block text-xl font-semibold text-slate-100 hover:text-emerald-400 transition-colors leading-tight group-hover:underline decoration-emerald-500/30 underline-offset-4"
                            >
                              {item.title}
                            </a>
                          </div>
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-shrink-0 p-3 rounded-xl bg-slate-800 text-slate-400 hover:bg-emerald-500 hover:text-white transition-all shadow-lg shadow-black/20 group-hover:scale-105"
                          >
                            <ExternalLink className="h-5 w-5" />
                          </a>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))
              ) : (
                <div className="text-center py-20 px-6 rounded-2xl border border-dashed border-slate-800 bg-slate-900/30">
                  <p className="text-slate-500 text-lg">No announcements found for this period.</p>
                </div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
};

export default AnnouncementsPage;
