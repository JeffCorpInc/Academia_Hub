import { useState } from "react";
import { useResources } from "@/hooks/use-resources";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ExternalLink, Book, Briefcase, FileText, Plus, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertResourceSchema } from "@shared/schema";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export default function ResourcesPage() {
  const { resources, isLoading, createResource, deleteResource } = useResources();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const categories = [
    { id: "assignment", label: "Assignments", icon: Briefcase },
    { id: "project", label: "Projects", icon: FileText },
    { id: "research_paper", label: "Research Papers", icon: Book },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-display font-bold">Resources</h1>
          <p className="text-muted-foreground">Library of your academic materials.</p>
        </div>
        <Button onClick={() => setIsDialogOpen(true)} className="gap-2 shadow-lg shadow-primary/25">
          <Plus className="w-4 h-4" /> Add Resource
        </Button>
      </div>

      <Tabs defaultValue="assignment" className="w-full">
        <TabsList className="w-full justify-start h-12 bg-transparent border-b rounded-none p-0 mb-6 space-x-6">
          {categories.map(cat => (
            <TabsTrigger 
              key={cat.id} 
              value={cat.id}
              className="px-0 pb-3 bg-transparent data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:shadow-none rounded-none text-muted-foreground data-[state=active]:text-foreground font-medium transition-all"
            >
              <div className="flex items-center gap-2">
                <cat.icon className="w-4 h-4" />
                {cat.label}
              </div>
            </TabsTrigger>
          ))}
        </TabsList>

        {categories.map(cat => {
          const categoryResources = resources?.filter(r => r.type === cat.id) || [];
          
          return (
            <TabsContent key={cat.id} value={cat.id} className="animate-in fade-in-50 slide-in-from-bottom-2 duration-300">
              <div className="grid gap-4">
                {isLoading ? (
                  <p>Loading...</p>
                ) : categoryResources.length > 0 ? (
                  categoryResources.map(resource => (
                    <Card key={resource.id} className="group flex flex-row items-center justify-between p-4 hover:border-primary/50 transition-colors">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-lg">{resource.title}</h3>
                          <span className="text-xs px-2 py-0.5 bg-secondary rounded-full text-secondary-foreground">
                            {resource.status}
                          </span>
                        </div>
                        {resource.description && (
                          <p className="text-sm text-muted-foreground">{resource.description}</p>
                        )}
                        {resource.link && (
                          <a 
                            href={resource.link} 
                            target="_blank" 
                            rel="noreferrer" 
                            className="text-sm text-primary hover:underline flex items-center gap-1 mt-2 w-fit"
                          >
                            <ExternalLink className="w-3 h-3" /> {resource.link}
                          </a>
                        )}
                      </div>
                      <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive" onClick={() => deleteResource.mutate(resource.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </Card>
                  ))
                ) : (
                  <div className="text-center py-12 border border-dashed rounded-lg text-muted-foreground">
                    No {cat.label.toLowerCase()} added yet.
                  </div>
                )}
              </div>
            </TabsContent>
          );
        })}
      </Tabs>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Resource</DialogTitle>
          </DialogHeader>
          <ResourceForm onSuccess={() => setIsDialogOpen(false)} onSubmit={(data) => createResource.mutate(data)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ResourceForm({ onSubmit, onSuccess }: { onSubmit: (data: any) => void, onSuccess: () => void }) {
  const form = useForm({
    resolver: zodResolver(insertResourceSchema),
    defaultValues: { title: "", description: "", link: "", type: "assignment", status: "active" }
  });

  const handleSubmit = (data: any) => {
    onSubmit(data);
    onSuccess();
  };

  return (
    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
      <div className="space-y-2">
        <Label>Title</Label>
        <Input {...form.register("title")} placeholder="E.g., Final Physics Project" />
      </div>
      <div className="space-y-2">
        <Label>Description</Label>
        <Input {...form.register("description")} placeholder="Details about the resource..." />
      </div>
      <div className="space-y-2">
        <Label>Link (Optional)</Label>
        <Input {...form.register("link")} placeholder="https://..." />
      </div>
      <div className="space-y-2">
        <Label>Type</Label>
        <Select defaultValue="assignment" onValueChange={(v) => form.setValue("type", v)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="assignment">Assignment</SelectItem>
            <SelectItem value="project">Project</SelectItem>
            <SelectItem value="research_paper">Research Paper</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button type="submit" className="w-full mt-4">Add Resource</Button>
    </form>
  );
}
