import { type Task } from "@shared/schema";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, Trash2, Edit2, Clock } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface TaskCardProps {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (id: number) => void;
  onStatusChange: (id: number, status: string) => void;
}

export function TaskCard({ task, onEdit, onDelete, onStatusChange }: TaskCardProps) {
  const priorityColors = {
    low: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
    medium: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300",
    high: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
  };

  const statusColors = {
    todo: "border-l-4 border-l-slate-400",
    in_progress: "border-l-4 border-l-blue-500",
    done: "border-l-4 border-l-green-500 opacity-60",
  };

  return (
    <Card className={cn(
      "group hover:shadow-md transition-all duration-300 border overflow-hidden",
      // @ts-ignore
      statusColors[task.status]
    )}>
      <CardHeader className="p-4 pb-2 space-y-2">
        <div className="flex justify-between items-start gap-2">
          <Badge variant="secondary" className={cn("capitalize font-medium shadow-none", 
            // @ts-ignore
            priorityColors[task.priority || "medium"]
          )}>
            {task.priority}
          </Badge>
          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onEdit(task)}>
              <Edit2 className="w-3.5 h-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => onDelete(task.id)}>
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
        <CardTitle className={cn("text-base font-semibold leading-tight", task.status === 'done' && "line-through text-muted-foreground")}>
          {task.title}
        </CardTitle>
      </CardHeader>
      
      <CardContent className="p-4 pt-0">
        {task.description && (
          <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
            {task.description}
          </p>
        )}
        
        {task.dueDate && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="w-3.5 h-3.5" />
            <span>Due {format(new Date(task.dueDate), "MMM d, yyyy")}</span>
          </div>
        )}
      </CardContent>

      <CardFooter className="p-2 bg-muted/30 border-t flex justify-between">
        <select 
          className="bg-transparent text-xs font-medium text-muted-foreground focus:outline-none cursor-pointer hover:text-foreground"
          value={task.status}
          onChange={(e) => onStatusChange(task.id, e.target.value)}
        >
          <option value="todo">To Do</option>
          <option value="in_progress">In Progress</option>
          <option value="done">Completed</option>
        </select>
      </CardFooter>
    </Card>
  );
}
