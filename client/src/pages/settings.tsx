import { useAuth } from "@/hooks/use-auth";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Camera, Linkedin, Github, Globe, User, UserCheck } from "lucide-react";
import { useRef, useState } from "react";

interface ProfileFormData {
  displayName: string;
  bio: string;
  email: string;
  role: string;
  gender: string;
  linkedinUrl: string;
  githubUrl: string;
  websiteUrl: string;
}

export default function SettingsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  const { register, handleSubmit, setValue, watch } = useForm<ProfileFormData>({
    defaultValues: {
      displayName: (user as any)?.displayName || "",
      bio: (user as any)?.bio || "",
      email: (user as any)?.email || "",
      role: (user as any)?.role || "",
      gender: (user as any)?.gender || "",
      linkedinUrl: (user as any)?.linkedinUrl || "",
      githubUrl: (user as any)?.githubUrl || "",
      websiteUrl: (user as any)?.websiteUrl || "",
    },
  });

  const updateProfile = useMutation({
    mutationFn: async (data: ProfileFormData) => {
      const res = await fetch("/api/user", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to update profile");
      return res.json();
    },
    onSuccess: (updatedUser) => {
      queryClient.setQueryData(["/api/user"], updatedUser);
      toast({ title: "Profile updated", description: "Your changes have been saved." });
    },
    onError: () => {
      toast({ variant: "destructive", title: "Update failed", description: "Could not save changes." });
    },
  });

  const uploadAvatar = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("avatar", file);
      const res = await fetch("/api/user/avatar", { method: "POST", body: formData });
      if (!res.ok) throw new Error("Avatar upload failed");
      return res.json();
    },
    onSuccess: ({ user: updatedUser }) => {
      queryClient.setQueryData(["/api/user"], updatedUser);
      toast({ title: "Avatar updated", description: "Profile picture saved successfully." });
    },
    onError: () => {
      toast({ variant: "destructive", title: "Upload failed", description: "Could not upload avatar." });
    },
  });

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const preview = URL.createObjectURL(file);
    setAvatarPreview(preview);
    uploadAvatar.mutate(file);
  };

  const currentAvatarUrl = avatarPreview || (user as any)?.avatarUrl || undefined;
  const initials = ((user as any)?.displayName || (user as any)?.username || "?")
    .substring(0, 2)
    .toUpperCase();

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-display font-bold">Settings</h1>
        <p className="text-muted-foreground">Manage your account and profile.</p>
      </div>

      {/* Avatar & Identity */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><User className="w-5 h-5" /> Profile Picture</CardTitle>
          <CardDescription>Upload a photo from your computer.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-6">
            <div className="relative group">
              <Avatar className="w-24 h-24 border-2 border-border">
                <AvatarImage src={currentAvatarUrl} />
                <AvatarFallback className="text-2xl">{initials}</AvatarFallback>
              </Avatar>
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
              >
                <Camera className="w-6 h-6 text-white" />
              </button>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleAvatarChange}
              />
            </div>
            <div className="space-y-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => avatarInputRef.current?.click()}
                disabled={uploadAvatar.isPending}
                className="gap-2"
              >
                <Camera className="w-4 h-4" />
                {uploadAvatar.isPending ? "Uploading..." : "Upload Photo"}
              </Button>
              <p className="text-xs text-muted-foreground">JPG, PNG, GIF or WebP · Max 5MB</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Profile Form */}
      <form onSubmit={handleSubmit((data) => updateProfile.mutate(data))}>
        <div className="space-y-4">
          {/* Basic Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><UserCheck className="w-5 h-5" /> Basic Information</CardTitle>
              <CardDescription>Your name, role, and personal details.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Display Name</Label>
                  <Input {...register("displayName")} placeholder="Your full name" />
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input value={(user as any)?.email || ""} type="email" disabled className="opacity-60" />
                  <p className="text-xs text-muted-foreground">Email cannot be changed.</p>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Role</Label>
                  <Select
                    defaultValue={(user as any)?.role || ""}
                    onValueChange={(v) => setValue("role", v)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select your role..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="student">Student</SelectItem>
                      <SelectItem value="teacher">Teacher</SelectItem>
                      <SelectItem value="professor">Professor</SelectItem>
                      <SelectItem value="director">Director</SelectItem>
                      <SelectItem value="owner">Owner</SelectItem>
                      <SelectItem value="researcher">Researcher</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Gender</Label>
                  <Select
                    defaultValue={(user as any)?.gender || ""}
                    onValueChange={(v) => setValue("gender", v)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select gender..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="non_binary">Non-binary</SelectItem>
                      <SelectItem value="prefer_not_to_say">Prefer not to say</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Bio</Label>
                <Textarea
                  {...register("bio")}
                  placeholder="Tell us a bit about yourself..."
                  className="h-24 resize-none"
                />
              </div>
            </CardContent>
          </Card>

          {/* Social Links */}
          <Card>
            <CardHeader>
              <CardTitle>Social & Web Presence</CardTitle>
              <CardDescription>Add your public profile links.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Linkedin className="w-4 h-4 text-blue-600" /> LinkedIn
                </Label>
                <Input
                  {...register("linkedinUrl")}
                  placeholder="https://linkedin.com/in/yourprofile"
                  type="url"
                />
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Github className="w-4 h-4" /> GitHub
                </Label>
                <Input
                  {...register("githubUrl")}
                  placeholder="https://github.com/yourusername"
                  type="url"
                />
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-green-600" /> Website
                </Label>
                <Input
                  {...register("websiteUrl")}
                  placeholder="https://yourwebsite.com"
                  type="url"
                />
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button type="submit" disabled={updateProfile.isPending} className="gap-2 shadow-lg shadow-primary/25">
              {updateProfile.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
