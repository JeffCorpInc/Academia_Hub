import { pgTable, text, serial, integer, boolean, timestamp, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export { sessions } from "./models/auth";

export const usersTable = pgTable("users_local", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  displayName: text("display_name"),
  bio: text("bio"),
  avatarUrl: text("avatar_url"),
  email: text("email"),
  role: text("role"), // student, teacher, professor, director, owner
  gender: text("gender"), // male, female, other, prefer_not_to_say
  linkedinUrl: text("linkedin_url"),
  githubUrl: text("github_url"),
  websiteUrl: text("website_url"),
});

export const tasks = pgTable("tasks", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  status: text("status").notNull().default("todo"), // todo, in_progress, done
  priority: text("priority").default("medium"), // low, medium, high
  dueDate: timestamp("due_date"),
});

export const notes = pgTable("notes", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  isFavorite: boolean("is_favorite").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const resources = pgTable("resources", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  link: text("link"),
  type: text("type").notNull(), // assignment, project, research_paper
  status: text("status").default("active"),
});

export const lectures = pgTable("lectures", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  title: text("title").notNull(),
  filename: text("filename").notNull(), // stored filename on disk
  originalName: text("original_name").notNull(),
  mimeType: text("mime_type").notNull(),
  size: integer("size").notNull(),
  uploadedAt: timestamp("uploaded_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(usersTable).pick({
  username: true,
  password: true,
  displayName: true,
  bio: true,
  avatarUrl: true,
  email: true,
  role: true,
  gender: true,
  linkedinUrl: true,
  githubUrl: true,
  websiteUrl: true,
});

export const insertTaskSchema = createInsertSchema(tasks, {
  dueDate: z.string().nullable().transform(val => val ? new Date(val) : null).optional(),
}).omit({ id: true, userId: true });

export const insertNoteSchema = createInsertSchema(notes).omit({ id: true, userId: true, createdAt: true });
export const insertResourceSchema = createInsertSchema(resources).omit({ id: true, userId: true });
export const insertLectureSchema = createInsertSchema(lectures).omit({ id: true, userId: true, uploadedAt: true });

export type User = typeof usersTable.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Task = typeof tasks.$inferSelect;
export type InsertTask = z.infer<typeof insertTaskSchema>;
export type Note = typeof notes.$inferSelect;
export type InsertNote = z.infer<typeof insertNoteSchema>;
export type Resource = typeof resources.$inferSelect;
export type InsertResource = z.infer<typeof insertResourceSchema>;
export type Lecture = typeof lectures.$inferSelect;
export type InsertLecture = z.infer<typeof insertLectureSchema>;
