import { type Note } from "@shared/schema";
import { Card, CardHeader, CardContent, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Edit, Trash, Star, Maximize2 } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface NoteCardProps {
  note: Note;
  onEdit: (note: Note) => void;
  onDelete: (id: number) => void;
  onToggleFavorite: (id: number, current: boolean) => void;
}

export function NoteCard({ note, onEdit, onDelete, onToggleFavorite }: NoteCardProps) {
  return (
    <Card className="group relative hover:shadow-lg transition-all duration-300 border-border/60 hover:border-border h-[280px] flex flex-col overflow-hidden">
      <div className="absolute top-3 right-3 flex gap-1 z-10">
        <Button 
          variant="ghost" 
          size="icon" 
          className={cn("h-8 w-8 rounded-full bg-background/50 backdrop-blur-sm", note.isFavorite ? "text-yellow-500 hover:text-yellow-600" : "text-muted-foreground hover:text-yellow-500 opacity-0 group-hover:opacity-100")}
          onClick={(e) => { e.stopPropagation(); onToggleFavorite(note.id, !!note.isFavorite); }}
        >
          <Star className={cn("w-4 h-4", note.isFavorite && "fill-current")} />
        </Button>
      </div>

      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-bold line-clamp-1 pr-8">{note.title}</CardTitle>
        <CardDescription className="text-xs">
          {format(new Date(note.createdAt || new Date()), "MMM d, yyyy")}
        </CardDescription>
      </CardHeader>
      
      <CardContent className="flex-1 overflow-hidden relative">
        <div className="prose prose-sm dark:prose-invert text-muted-foreground line-clamp-[8] text-sm leading-relaxed">
          {note.content}
        </div>
        
        {/* Gradient overlay for long text */}
        <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-card to-transparent pointer-events-none" />
      </CardContent>

      <div className="p-3 border-t bg-muted/30 flex justify-end gap-2 translate-y-full group-hover:translate-y-0 transition-transform duration-200">
        <Button variant="ghost" size="sm" className="h-8 px-2 text-xs" onClick={() => onEdit(note)}>
          <Edit className="w-3.5 h-3.5 mr-1.5" /> Edit
        </Button>
        <Button variant="ghost" size="sm" className="h-8 px-2 text-xs text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => onDelete(note.id)}>
          <Trash className="w-3.5 h-3.5 mr-1.5" /> Delete
        </Button>
      </div>
    </Card>
  );
}
