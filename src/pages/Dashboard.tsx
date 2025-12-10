import { useAuth } from "@/hooks/use-auth";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Smile, 
  Frown, 
  Meh, 
  CloudRain, 
  Sun, 
  Zap, 
  Heart, 
  Activity,
  Calendar as CalendarIcon,
  LogOut
} from "lucide-react";
// import { format } from "date-fns"; // Removing dependency to be safe

const MOODS = [
  { label: "Happy", icon: Smile, color: "text-yellow-500", bg: "bg-yellow-500/10" },
  { label: "Calm", icon: Sun, color: "text-orange-400", bg: "bg-orange-400/10" },
  { label: "Neutral", icon: Meh, color: "text-gray-400", bg: "bg-gray-400/10" },
  { label: "Sad", icon: Frown, color: "text-blue-400", bg: "bg-blue-400/10" },
  { label: "Anxious", icon: CloudRain, color: "text-indigo-400", bg: "bg-indigo-400/10" },
  { label: "Energetic", icon: Zap, color: "text-purple-500", bg: "bg-purple-500/10" },
  { label: "Loved", icon: Heart, color: "text-pink-500", bg: "bg-pink-500/10" },
];

export default function Dashboard() {
  const { user, signOut } = useAuth();
  const createEntry = useMutation(api.entries.createEntry);
  const entries = useQuery(api.entries.getEntries);
  
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const [intensity, setIntensity] = useState([5]);
  const [note, setNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!selectedMood) {
      toast.error("Please select a mood");
      return;
    }

    setIsSubmitting(true);
    try {
      await createEntry({
        mood: selectedMood,
        intensity: intensity[0],
        note: note,
        tags: [],
      });
      toast.success("Mood logged successfully");
      setSelectedMood(null);
      setNote("");
      setIntensity([5]);
    } catch (error) {
      toast.error("Failed to log mood");
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getMoodIcon = (moodLabel: string) => {
    const mood = MOODS.find(m => m.label === moodLabel);
    return mood ? mood.icon : Activity;
  };

  const getMoodColor = (moodLabel: string) => {
    const mood = MOODS.find(m => m.label === moodLabel);
    return mood ? mood.color : "text-gray-500";
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <header className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-primary">Emotion</h1>
            <p className="text-muted-foreground">Welcome back, {user?.name || "Friend"}</p>
          </div>
          <Button variant="ghost" size="icon" onClick={() => signOut()}>
            <LogOut className="h-5 w-5" />
          </Button>
        </header>

        {/* Mood Input Section */}
        <Card className="border-none shadow-lg bg-card/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-xl">How are you feeling right now?</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
              {MOODS.map((mood) => (
                <motion.button
                  key={mood.label}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setSelectedMood(mood.label)}
                  className={`flex flex-col items-center justify-center p-4 rounded-xl transition-all ${
                    selectedMood === mood.label
                      ? `${mood.bg} ring-2 ring-primary ring-offset-2`
                      : "hover:bg-secondary/50"
                  }`}
                >
                  <mood.icon className={`h-8 w-8 mb-2 ${mood.color}`} />
                  <span className="text-sm font-medium">{mood.label}</span>
                </motion.button>
              ))}
            </div>

            <AnimatePresence>
              {selectedMood && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-6 overflow-hidden"
                >
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <label className="text-sm font-medium">Intensity: {intensity}</label>
                      <span className="text-xs text-muted-foreground">1 = Mild, 10 = Intense</span>
                    </div>
                    <Slider
                      value={intensity}
                      onValueChange={setIntensity}
                      max={10}
                      min={1}
                      step={1}
                      className="py-4"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Add a note (optional)</label>
                    <Textarea
                      placeholder="What's on your mind?"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      className="resize-none bg-background/50"
                      rows={3}
                    />
                  </div>

                  <Button 
                    onClick={handleSubmit} 
                    disabled={isSubmitting}
                    className="w-full"
                  >
                    {isSubmitting ? "Logging..." : "Log Mood"}
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>

        {/* History Section */}
        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-4">
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" />
              Recent Entries
            </h2>
            <div className="space-y-4">
              {entries === undefined ? (
                <div className="text-center py-8 text-muted-foreground">Loading history...</div>
              ) : entries.length === 0 ? (
                <Card className="bg-secondary/30 border-dashed">
                  <CardContent className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                    <Smile className="h-12 w-12 mb-4 opacity-20" />
                    <p>No entries yet. Start tracking your mood!</p>
                  </CardContent>
                </Card>
              ) : (
                entries.map((entry) => {
                  const Icon = getMoodIcon(entry.mood);
                  return (
                    <motion.div
                      key={entry._id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      <Card className="overflow-hidden hover:shadow-md transition-shadow bg-card/40 backdrop-blur-sm">
                        <CardContent className="p-4 flex gap-4">
                          <div className={`p-3 rounded-full h-fit ${MOODS.find(m => m.label === entry.mood)?.bg || "bg-secondary"}`}>
                            <Icon className={`h-6 w-6 ${getMoodColor(entry.mood)}`} />
                          </div>
                          <div className="flex-1">
                            <div className="flex justify-between items-start">
                              <div>
                                <h3 className="font-semibold text-lg">{entry.mood}</h3>
                                <p className="text-xs text-muted-foreground flex items-center gap-1">
                                  <CalendarIcon className="h-3 w-3" />
                                  {new Date(entry._creationTime).toLocaleDateString(undefined, {
                                    month: "short",
                                    day: "numeric",
                                    year: "numeric",
                                    hour: "numeric",
                                    minute: "numeric",
                                  })}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-medium px-2 py-1 rounded-full bg-secondary">
                                  Intensity: {entry.intensity}/10
                                </span>
                              </div>
                            </div>
                            {entry.note && (
                              <p className="mt-2 text-sm text-muted-foreground bg-background/50 p-3 rounded-md">
                                {entry.note}
                              </p>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })
              )}
            </div>
          </div>

          {/* Stats/Insights Sidebar */}
          <div className="space-y-4">
            <h2 className="text-xl font-semibold">Insights</h2>
            <Card className="bg-gradient-to-br from-primary/10 to-secondary/10 border-none">
              <CardContent className="p-6">
                <h3 className="font-medium mb-2">Weekly Summary</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Keep tracking to unlock detailed insights about your emotional well-being.
                </p>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Entries this week</span>
                    <span className="font-bold">{entries?.length || 0}</span>
                  </div>
                  {/* Placeholder for more stats */}
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-card/40">
              <CardContent className="p-6">
                <h3 className="font-medium mb-2">Daily Quote</h3>
                <blockquote className="text-sm italic text-muted-foreground border-l-2 border-primary pl-4">
                  "Feelings are something you have; not something you are."
                  <footer className="text-xs mt-2 not-italic opacity-70">— Shannon L. Alder</footer>
                </blockquote>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
