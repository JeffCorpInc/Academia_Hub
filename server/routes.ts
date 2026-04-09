import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth as setupLocalAuth } from "./auth";
import { setupAuth as setupReplitAuth } from "./replit_integrations/auth";
import { api } from "@shared/routes";
import { z } from "zod";
import multer from "multer";
import path from "path";
import fs from "fs";
import { randomUUID } from "crypto";

// Setup multer for lecture file uploads
const lectureUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      const userId = (req.user as any)?.id;
      const dir = path.join(process.cwd(), "uploads", "lectures", String(userId));
      fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname);
      cb(null, `${randomUUID()}${ext}`);
    },
  }),
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB
  fileFilter: (req, file, cb) => {
    const allowed = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-powerpoint",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "text/plain",
      "application/zip",
    ];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("File type not supported"));
    }
  },
});

// Setup multer for avatar uploads
const avatarUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      const dir = path.join(process.cwd(), "uploads", "avatars");
      fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (req, file, cb) => {
      const userId = (req.user as any)?.id;
      const ext = path.extname(file.originalname);
      cb(null, `${userId}${ext}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed for avatars"));
    }
  },
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Setup authentication
  setupLocalAuth(app);
  await setupReplitAuth(app);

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

  // --- Lectures Routes ---
  app.get("/api/lectures", requireAuth, async (req, res) => {
    const items = await storage.getLectures(req.user!.id);
    res.json(items);
  });

  app.post("/api/lectures/upload", requireAuth, lectureUpload.single("file"), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }
      const title = req.body.title || req.file.originalname;
      const lecture = await storage.createLecture({
        userId: req.user!.id,
        title,
        filename: req.file.filename,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        size: req.file.size,
      });
      res.status(201).json(lecture);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // Serve lecture file — inline for PDFs, download for others
  app.get("/api/lectures/:id/file", requireAuth, async (req, res) => {
    const id = parseInt(req.params.id);
    const lecture = await storage.getLecture(id);
    if (!lecture) return res.status(404).json({ message: "Lecture not found" });
    if (lecture.userId !== req.user!.id) return res.status(403).json({ message: "Forbidden" });

    const filePath = path.join(
      process.cwd(),
      "uploads",
      "lectures",
      String(lecture.userId),
      lecture.filename
    );

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: "File not found on disk" });
    }

    const isPdf = lecture.mimeType === "application/pdf";
    res.setHeader("Content-Type", lecture.mimeType);
    res.setHeader(
      "Content-Disposition",
      isPdf
        ? `inline; filename="${lecture.originalName}"`
        : `attachment; filename="${lecture.originalName}"`
    );
    res.setHeader("Content-Length", lecture.size);
    fs.createReadStream(filePath).pipe(res);
  });

  app.delete("/api/lectures/:id", requireAuth, async (req, res) => {
    const id = parseInt(req.params.id);
    const lecture = await storage.getLecture(id);
    if (!lecture) return res.status(404).json({ message: "Lecture not found" });
    if (lecture.userId !== req.user!.id) return res.status(403).json({ message: "Forbidden" });

    // Delete file from disk
    const filePath = path.join(
      process.cwd(),
      "uploads",
      "lectures",
      String(lecture.userId),
      lecture.filename
    );
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    await storage.deleteLecture(id);
    res.sendStatus(204);
  });

  // --- Avatar Upload ---
  app.post("/api/user/avatar", requireAuth, avatarUpload.single("avatar"), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }
      const avatarUrl = `/api/user/avatar/${req.user!.id}${path.extname(req.file.originalname)}`;
      const updated = await storage.updateUser(req.user!.id, { avatarUrl });
      res.json({ avatarUrl, user: updated });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // Serve avatar files
  app.get("/api/user/avatar/:filename", async (req, res) => {
    const filePath = path.join(process.cwd(), "uploads", "avatars", req.params.filename);
    if (!fs.existsSync(filePath)) return res.status(404).send("Not found");
    res.sendFile(filePath);
  });

  return httpServer;
}
