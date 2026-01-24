import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth as setupLocalAuth } from "./auth";
import { setupAuth as setupReplitAuth, registerAuthRoutes } from "./replit_integrations/auth";
import { api } from "@shared/routes";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Setup authentication
  setupLocalAuth(app);
  await setupReplitAuth(app);
  registerAuthRoutes(app);

  // Helper to ensure user is authenticated
  const requireAuth = (req: any, res: any, next: any) => {
    if (req.isAuthenticated()) {
      return next();
    }
    res.status(401).json({ message: "Unauthorized" });
  };

  // --- Tasks Routes ---
  app.get(api.tasks.list.path, requireAuth, async (req, res) => {
    const tasks = await storage.getTasks(req.user!.id);
    res.json(tasks);
  });

  app.post(api.tasks.create.path, requireAuth, async (req, res) => {
    try {
      const input = api.tasks.create.input.parse(req.body);
      const task = await storage.createTask({ 
        ...input, 
        userId: req.user!.id,
        dueDate: input.dueDate ? new Date(input.dueDate) : null
      });
      res.status(201).json(task);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.patch(api.tasks.update.path.replace(":id", ":id"), requireAuth, async (req, res) => {
    const id = parseInt(req.params.id);
    try {
      const input = api.tasks.update.input.parse(req.body);
      const updated = await storage.updateTask(id, {
        ...input,
        dueDate: input.dueDate ? new Date(input.dueDate) : undefined
      });
      if (!updated) return res.status(404).json({ message: "Task not found" });
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.delete(api.tasks.delete.path.replace(":id", ":id"), requireAuth, async (req, res) => {
    const id = parseInt(req.params.id);
    await storage.deleteTask(id);
    res.sendStatus(204);
  });

  // --- Notes Routes ---
  app.get(api.notes.list.path, requireAuth, async (req, res) => {
    const notes = await storage.getNotes(req.user!.id);
    res.json(notes);
  });

  app.post(api.notes.create.path, requireAuth, async (req, res) => {
    try {
      const input = api.notes.create.input.parse(req.body);
      const note = await storage.createNote({ ...input, userId: req.user!.id });
      res.status(201).json(note);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.patch(api.notes.update.path.replace(":id", ":id"), requireAuth, async (req, res) => {
    const id = parseInt(req.params.id);
    try {
      const input = api.notes.update.input.parse(req.body);
      const updated = await storage.updateNote(id, input);
      if (!updated) return res.status(404).json({ message: "Note not found" });
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.delete(api.notes.delete.path.replace(":id", ":id"), requireAuth, async (req, res) => {
    const id = parseInt(req.params.id);
    await storage.deleteNote(id);
    res.sendStatus(204);
  });

  // --- Resources Routes ---
  app.get(api.resources.list.path, requireAuth, async (req, res) => {
    const resources = await storage.getResources(req.user!.id);
    res.json(resources);
  });

  app.post(api.resources.create.path, requireAuth, async (req, res) => {
    try {
      const input = api.resources.create.input.parse(req.body);
      const resource = await storage.createResource({ ...input, userId: req.user!.id });
      res.status(201).json(resource);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.patch(api.resources.update.path.replace(":id", ":id"), requireAuth, async (req, res) => {
    const id = parseInt(req.params.id);
    try {
      const input = api.resources.update.input.parse(req.body);
      const updated = await storage.updateResource(id, input);
      if (!updated) return res.status(404).json({ message: "Resource not found" });
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.delete(api.resources.delete.path.replace(":id", ":id"), requireAuth, async (req, res) => {
    const id = parseInt(req.params.id);
    await storage.deleteResource(id);
    res.sendStatus(204);
  });

  return httpServer;
}
