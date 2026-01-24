import { useAuth } from "@/hooks/use-auth";
import { useTasks } from "@/hooks/use-tasks";
import { useNotes } from "@/hooks/use-notes";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { CheckCircle2, Clock, StickyNote, ArrowRight, Calendar } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

export default function Dashboard() {
  const { user } = useAuth();
  const { tasks } = useTasks();
  const { notes } = useNotes();

  const activeTasks = tasks?.filter(t => t.status !== 'done') || [];
  const dueSoonTasks = activeTasks
    .filter(t => t.dueDate)
    .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime())
    .slice(0, 3);
  
  const recentNotes = notes?.slice(0, 3) || [];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-display font-bold">Hello, {user?.displayName || user?.username}</h2>
        <p className="text-muted-foreground mt-2">Here's an overview of your academic progress today.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <StatCard 
          title="Active Tasks" 
          value={activeTasks.length} 
          icon={CheckCircle2} 
          color="text-primary" 
          bg="bg-primary/10"
        />
        <StatCard 
          title="Total Notes" 
          value={notes?.length || 0} 
          icon={StickyNote} 
          color="text-orange-500" 
          bg="bg-orange-500/10"
        />
        <StatCard 
          title="Upcoming Deadlines" 
          value={dueSoonTasks.length} 
          icon={Clock} 
          color="text-red-500" 
          bg="bg-red-500/10"
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Due Soon Section */}
        <Card className="h-full border-l-4 border-l-primary shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Due Soon</CardTitle>
              <CardDescription>Tasks requiring your immediate attention</CardDescription>
            </div>
            <Link href="/tasks">
              <Button variant="ghost" size="sm" className="gap-1">View All <ArrowRight className="w-4 h-4" /></Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {dueSoonTasks.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <CheckCircle2 className="w-12 h-12 mx-auto mb-3 opacity-20" />
                <p>No upcoming deadlines. Great job!</p>
              </div>
            ) : (
              dueSoonTasks.map(task => (
                <div key={task.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border border-transparent hover:border-primary/20 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${task.priority === 'high' ? 'bg-red-500' : 'bg-primary'}`} />
                    <span className="font-medium truncate max-w-[200px]">{task.title}</span>
                  </div>
                  <span className="text-xs text-muted-foreground flex items-center gap-1 bg-background px-2 py-1 rounded">
                    <Calendar className="w-3 h-3" />
                    {task.dueDate ? format(new Date(task.dueDate), "MMM d") : "No date"}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Recent Notes Section */}
        <Card className="h-full border-l-4 border-l-orange-400 shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Notes</CardTitle>
              <CardDescription>Your latest thoughts and research</CardDescription>
            </div>
            <Link href="/notes">
              <Button variant="ghost" size="sm" className="gap-1">View All <ArrowRight className="w-4 h-4" /></Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {recentNotes.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <StickyNote className="w-12 h-12 mx-auto mb-3 opacity-20" />
                <p>No notes yet. Start writing!</p>
              </div>
            ) : (
              recentNotes.map(note => (
                <div key={note.id} className="p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors cursor-default group">
                  <div className="flex justify-between items-start mb-1">
                    <h4 className="font-medium">{note.title}</h4>
                    <span className="text-[10px] text-muted-foreground uppercase tracking-wide">
                      {note.createdAt ? format(new Date(note.createdAt), "MMM d") : ""}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-1 group-hover:text-foreground transition-colors">
                    {note.content}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color, bg }: { title: string, value: number, icon: any, color: string, bg: string }) {
  return (
    <Card className="border-none shadow-sm hover:shadow-md transition-all">
      <CardContent className="p-6 flex items-center gap-4">
        <div className={`p-3 rounded-xl ${bg} ${color}`}>
          <Icon className="w-6 h-6" />
        </div>
        <div>
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <h3 className="text-2xl font-bold">{value}</h3>
        </div>
      </CardContent>
    </Card>
  );
}
