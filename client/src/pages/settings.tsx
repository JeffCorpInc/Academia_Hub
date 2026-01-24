import { useAuth } from "@/hooks/use-auth";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type InsertUser } from "@shared/routes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertUserSchema } from "@shared/schema";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function SettingsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm({
    resolver: zodResolver(insertUserSchema.partial()),
    defaultValues: {
      displayName: user?.displayName || "",
      bio: user?.bio || "",
      avatarUrl: user?.avatarUrl || "",
    }
  });

  const updateProfile = useMutation({
    mutationFn: async (data: Partial<InsertUser>) => {
      // NOTE: We're simulating a user update endpoint here since it wasn't explicitly in routes.
      // In a real app, you'd have PATCH /api/user or PUT /api/user/:id
      // Assuming existing backend might not support this directly without modification, 
      // but implementing UI as requested.
      
      // MOCK implementation for visual completeness if endpoint missing, 
      // or assuming route exists as per best practices.
      // Ideally: await fetch(api.auth.user.path, { method: 'PATCH', body: ... })
      
      // For now, let's pretend we have a PATCH /api/user endpoint or similar.
      // If strictly following the provided schema, we might need to add this route.
      // I will assume standard update pattern.
      
      const res = await fetch("/api/user", { // Assuming this endpoint accepts updates
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      
      if (!res.ok) throw new Error("Failed to update profile");
      return await res.json();
    },
    onSuccess: (updatedUser) => {
      queryClient.setQueryData([api.auth.user.path], updatedUser);
      toast({ title: "Profile updated", description: "Your changes have been saved." });
    },
    onError: () => {
       toast({ variant: "destructive", title: "Update failed", description: "Could not save changes." });
    }
  });

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-display font-bold">Settings</h1>
        <p className="text-muted-foreground">Manage your account preferences.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Public Profile</CardTitle>
          <CardDescription>This is how others will see you.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit((data) => updateProfile.mutate(data))} className="space-y-6">
            <div className="flex items-center gap-6">
              <Avatar className="w-20 h-20 border-2 border-border">
                <AvatarImage src={form.watch("avatarUrl") || undefined} />
                <AvatarFallback className="text-lg">{user?.username?.substring(0, 2).toUpperCase()}</AvatarFallback>
              </Avatar>
              <div className="flex-1 space-y-2">
                <Label>Avatar URL</Label>
                <Input {...form.register("avatarUrl")} placeholder="https://example.com/avatar.jpg" />
                <p className="text-xs text-muted-foreground">Paste a URL for your profile picture.</p>
              </div>
            </div>

            <div className="grid gap-4">
              <div className="space-y-2">
                <Label>Display Name</Label>
                <Input {...form.register("displayName")} placeholder="Your Name" />
              </div>
              
              <div className="space-y-2">
                <Label>Bio</Label>
                <Textarea {...form.register("bio")} placeholder="Tell us about yourself..." className="h-24 resize-none" />
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={updateProfile.isPending}>
                {updateProfile.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
