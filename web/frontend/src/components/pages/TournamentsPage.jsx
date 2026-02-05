import React from "react";
import { useNavigate } from "react-router-dom";
import { Trophy, Users, Award, Target, CheckCircle2, ArrowRight } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "../ui/card";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";

const TournamentsPage = () => {
  const navigate = useNavigate();

  const workflowSteps = [
    {
      title: "Register for the tournament of the month",
      description:
        "Browse the available monthly virtual competitions and pick the one that matches your sport and level.",
    },
    {
      title: "Submit performance videos",
      description:
        "Record and upload your performance videos as per the event guidelines and timelines.",
    },
    {
      title: "AI verifies and scores the performance",
      description:
        "Submissions are processed and evaluated before results are locked in the leaderboard.",
    },
    {
      title: "Results & leaderboard",
      description:
        "Once verified, results appear on transparent leaderboards so everyone can see rankings clearly.",
    },
    {
      title: "Rewards & recognition",
      description:
        "Top performers earn recognition, certificates and visibility for higher‑level trials and programs.",
    },
  ];

  const sampleLeaderboard = [
    { rank: 1, name: "Demo Athlete", sport: "Cricket", score: "98.5", tag: "Top performer" },
    { rank: 2, name: "Sample Sprinter", sport: "Athletics", score: "95.2", tag: "Rising star" },
    { rank: 3, name: "Practice Player", sport: "Football", score: "92.0", tag: "Consistent" },
  ];

  return (
    <div className="max-w-5xl mx-auto mt-6 mb-10 space-y-8">
      {/* Hero / Intro */}
      <div className="grid md:grid-cols-2 gap-6 items-start">
        <div className="space-y-4">
          <div className="inline-flex items-center space-x-2 bg-purple-100/70 px-3 py-1 rounded-full text-xs font-medium text-purple-700">
            <Trophy className="h-4 w-4" />
            <span>Monthly virtual competitions</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 leading-tight">
            Tournaments & Virtual Competitions
          </h1>
          <p className="text-slate-600 text-sm md:text-base">
            Participate in recurring online tournaments, track your progress on transparent
            leaderboards, and unlock real opportunities for athletic growth and recognition.
          </p>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="p-3 rounded-xl bg-white/80 border border-purple-100 flex items-start space-x-2">
              <Users className="h-4 w-4 text-purple-500 mt-0.5" />
              <div>
                <div className="font-semibold text-slate-800">Regular participation</div>
                <div className="text-slate-500 text-xs">
                  Athletes can join monthly virtual competitions from anywhere.
                </div>
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white/80 border border-indigo-100 flex items-start space-x-2">
              <Award className="h-4 w-4 text-indigo-500 mt-0.5" />
              <div>
                <div className="font-semibold text-slate-800">Rewards & recognition</div>
                <div className="text-slate-500 text-xs">
                  Top performers earn certificates and visibility for trials and programs.
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button
              className="bg-gradient-to-r from-purple-500 to-indigo-500 text-white shadow-md"
              onClick={() => navigate("/tournaments/register")}
            >
              Register for this month&apos;s tournament
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
            <Button
              variant="outline"
              className="border-purple-200 text-purple-700 hover:bg-purple-50"
              onClick={() => navigate("/explore")}
            >
              View athletes & scouts
            </Button>
          </div>
        </div>

        <Card className="glass-card border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-slate-800">
              <span>Current Monthly Tournament</span>
              <Badge className="bg-green-100 text-green-700 border-0">Registrations open</Badge>
            </CardTitle>
            <CardDescription>
              Upload your performance videos to the current monthly tournament and compete with other athletes.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between text-sm">
              <div>
                <p className="font-semibold text-slate-800">All India Fitness Challenge</p>
                <p className="text-slate-500 text-xs">Virtual • Multi-sport • Beginner to Advanced</p>
              </div>
              <Badge variant="secondary" className="bg-purple-100 text-purple-600">
                Demo
              </Badge>
            </div>
            <div className="grid grid-cols-3 gap-3 text-xs text-slate-600">
              <div className="p-2 rounded-lg bg-white/70">
                <div className="font-semibold text-slate-800">Next cycle</div>
                <div>1st of every month</div>
              </div>
              <div className="p-2 rounded-lg bg-white/70">
                <div className="font-semibold text-slate-800">Format</div>
                <div>Video submissions</div>
              </div>
              <div className="p-2 rounded-lg bg-white/70">
                <div className="font-semibold text-slate-800">Spots</div>
                <div>Open to all athletes</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Transparency / Motivation / Community / Rewards */}
      <div className="grid md:grid-cols-3 gap-6">
        <Card className="glass-card border-0 shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-purple-700">
              <Target className="h-5 w-5" />
              <span>Transparent competition</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-slate-600">
            <p>
              Transparent leaderboards and clear ranking systems keep competition fair and easy to
              understand.
            </p>
            <p>
              Every athlete knows exactly where they stand, which drives motivation and consistent
              improvement.
            </p>
          </CardContent>
        </Card>

        <Card className="glass-card border-0 shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-indigo-700">
              <Award className="h-5 w-5" />
              <span>Rewards & pathways</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-slate-600">
            <p>
              Top performers gain recognition and certificates that highlight their achievements
              over time.
            </p>
            <p>
              Strong performances can create pathways toward higher-level trials, programs or
              sponsorship opportunities.
            </p>
          </CardContent>
        </Card>

        <Card className="glass-card border-0 shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-violet-700">
              <Users className="h-5 w-5" />
              <span>Community & motivation</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-slate-600">
            <p>
              Monthly tournaments bring athletes, scouts and fans together around clear
              performance goals.
            </p>
            <p>
              Competing alongside others builds accountability, social motivation and a sense of
              belonging.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Workflow section */}
      <Card className="glass-card border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2 text-slate-800">
            <CheckCircle2 className="h-5 w-5 text-green-500" />
            <span>How tournaments work</span>
          </CardTitle>
          <CardDescription>
            A simple monthly workflow so athletes can participate, submit, and track results
            smoothly.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-5 gap-4">
            {workflowSteps.map((step, index) => (
              <div
                key={step.title}
                className="relative p-3 rounded-xl bg-white/80 border border-purple-100 flex flex-col h-full"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-purple-500 text-white text-xs font-semibold">
                    {index + 1}
                  </span>
                </div>
                <div className="font-semibold text-xs text-slate-800 mb-1">{step.title}</div>
                <div className="text-[11px] text-slate-500 flex-1">{step.description}</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Sample leaderboard */}
      <Card className="glass-card border-0 shadow-md">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2 text-slate-800">
            <Trophy className="h-5 w-5 text-yellow-500" />
            <span>Example leaderboard</span>
          </CardTitle>
          <CardDescription>
            A simple mock leaderboard to show how rankings and recognition could appear for monthly
            tournaments.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {sampleLeaderboard.map((entry) => (
              <div
                key={entry.rank}
                className="flex items-center justify-between px-3 py-2 rounded-lg bg-white/80 border border-slate-100"
              >
                <div className="flex items-center space-x-3">
                  <span className="text-sm font-bold text-slate-700 w-5 text-center">
                    #{entry.rank}
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{entry.name}</div>
                    <div className="text-xs text-slate-500">
                      {entry.sport} • Score {entry.score}
                    </div>
                  </div>
                </div>
                <Badge variant="secondary" className="bg-purple-100 text-purple-600">
                  {entry.tag}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default TournamentsPage;


