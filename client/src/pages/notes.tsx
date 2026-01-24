import { useState } from "react";
import { useNotes } from "@/hooks/use-notes";
import { NoteCard } from "@/components/note-card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertNoteSchema, type Note } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";

export default function NotesPage() {
  const { notes, isLoading, createNote, updateNote, deleteNote } = useNotes();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);

  // Sort: Favorites first, then by date
  const sortedNotes = notes?.slice().sort((a, b) => {
    if (a.isFavorite === b.isFavorite) {
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    }
    return a.isFavorite ? -1 : 1;
  }) || [];

  const handleEdit = (note: Note) => {
    setEditingNote(note);
    setIsDialogOpen(true);
  };

  const handleClose = () => {
    setIsDialogOpen(false);
    setEditingNote(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-display font-bold">Notes</h1>
          <p className="text-muted-foreground">Capture your ideas and research.</p>
        </div>
        <Button onClick={() => setIsDialogOpen(true)} className="gap-2 shadow-lg shadow-primary/25">
          <Plus className="w-4 h-4" /> New Note
        </Button>
      </div>

      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-64 w-full rounded-xl" />)}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {sortedNotes.map(note => (
            <NoteCard 
              key={note.id} 
              note={note} 
              onEdit={handleEdit} 
              onDelete={deleteNote.mutate}
              onToggleFavorite={(id, isFavorite) => updateNote.mutate({ id, isFavorite: !isFavorite })}
            />
          ))}
          {/* Empty State */}
          {sortedNotes.length === 0 && (
            <div className="col-span-full py-16 text-center border-2 border-dashed border-border rounded-xl">
              <h3 className="text-lg font-medium">No notes yet</h3>
              <p className="text-muted-foreground mb-4">Click "New Note" to get started.</p>
              <Button variant="outline" onClick={() => setIsDialogOpen(true)}>Create First Note</Button>
            </div>
          )}
        </div>
      )}

      <NoteDialog 
        open={isDialogOpen} 
        onOpenChange={(open) => !open && handleClose()} 
        onSubmit={(data) => {
          if (editingNote) {
            updateNote.mutate({ id: editingNote.id, ...data });
          } else {
            createNote.mutate(data);
          }
          handleClose();
        }}
        initialData={editingNote}
      />
    </div>
  );
}

function NoteDialog({ open, onOpenChange, onSubmit, initialData }: any) {
  const form = useForm({
    resolver: zodResolver(insertNoteSchema),
    defaultValues: initialData || { title: "", content: "" },
    values: initialData
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>{initialData ? "Edit Note" : "Create New Note"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex-1 flex flex-col gap-4 mt-4">
          <div className="space-y-2">
            <Label>Title</Label>
            <Input {...form.register("title")} placeholder="Note Title" className="font-semibold text-lg" />
            {form.formState.errors.title && <span className="text-xs text-destructive">{form.formState.errors.title.message as string}</span>}
          </div>
          <div className="space-y-2 flex-1 flex flex-col">
            <Label>Content</Label>
            <Textarea 
              {...form.register("content")} 
              placeholder="Start typing..." 
              className="flex-1 resize-none font-mono text-sm leading-relaxed" 
            />
             {form.formState.errors.content && <span className="text-xs text-destructive">{form.formState.errors.content.message as string}</span>}
          </div>
          <div className="flex justify-end pt-2">
            <Button type="submit">{initialData ? "Save Changes" : "Create Note"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
