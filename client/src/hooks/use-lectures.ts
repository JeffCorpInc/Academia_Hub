import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import type { Lecture } from "@shared/schema";

export function useLectures() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: lectures, isLoading, error } = useQuery<Lecture[]>({
    queryKey: ["/api/lectures"],
    queryFn: async () => {
      const res = await fetch("/api/lectures");
      if (!res.ok) throw new Error("Failed to fetch lectures");
      return res.json();
    },
  });

  const uploadLecture = useMutation({
    mutationFn: async ({ file, title }: { file: File; title: string }) => {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("title", title);
      const res = await fetch("/api/lectures/upload", {
        method: "POST",
        body: formData,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Upload failed" }));
        throw new Error(err.message);
      }
      return res.json() as Promise<Lecture>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lectures"] });
      toast({ title: "Lecture uploaded", description: "File saved successfully." });
    },
    onError: (err: Error) => {
      toast({ variant: "destructive", title: "Upload failed", description: err.message });
    },
  });

  const deleteLecture = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/lectures/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete lecture");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lectures"] });
      toast({ title: "Lecture removed", description: "File deleted successfully." });
    },
    onError: () => {
      toast({ variant: "destructive", title: "Error", description: "Failed to delete lecture." });
    },
  });

  return { lectures, isLoading, error, uploadLecture, deleteLecture };
}
