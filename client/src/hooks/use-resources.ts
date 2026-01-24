import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type InsertResource } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function useResources() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: resources, isLoading, error } = useQuery({
    queryKey: [api.resources.list.path],
    queryFn: async () => {
      const res = await fetch(api.resources.list.path);
      if (!res.ok) throw new Error("Failed to fetch resources");
      return api.resources.list.responses[200].parse(await res.json());
    },
  });

  const createResource = useMutation({
    mutationFn: async (resource: InsertResource) => {
      const res = await fetch(api.resources.create.path, {
        method: api.resources.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(resource),
      });
      if (!res.ok) throw new Error("Failed to create resource");
      return api.resources.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.resources.list.path] });
      toast({ title: "Resource added", description: "Successfully added to library." });
    },
  });

  const deleteResource = useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.resources.delete.path, { id });
      const res = await fetch(url, { method: api.resources.delete.method });
      if (!res.ok) throw new Error("Failed to delete resource");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.resources.list.path] });
      toast({ title: "Resource removed", description: "Deleted successfully." });
    },
  });

  return { resources, isLoading, error, createResource, deleteResource };
}
