import { storage } from "./storage";
import { hashPassword } from "./auth";

async function seed() {
  const existingUser = await storage.getUserByUsername("demo");
  if (!existingUser) {
    const password = await hashPassword("demo123");
    const user = await storage.createUser({
      username: "demo",
      password,
      displayName: "Demo User",
      bio: "I am a student managing my academic life.",
      avatarUrl: "https://github.com/shadcn.png"
    });

    console.log("Created demo user");

    await storage.createTask({
      userId: user.id,
      title: "Complete Research Paper",
      description: "Draft the methodology section for the AI Ethics paper.",
      status: "in_progress",
      priority: "high",
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 1 week
    });

    await storage.createTask({
      userId: user.id,
      title: "Study for Calculus Exam",
      description: "Review chapters 4 and 5.",
      status: "todo",
      priority: "medium",
      dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000) // 3 days
    });

    await storage.createNote({
      userId: user.id,
      title: "Thesis Ideas",
      content: "1. Impact of AI on education.\n2. Sustainable energy solutions.\n3. Urban planning in 2050.",
      isFavorite: true
    });

    await storage.createResource({
      userId: user.id,
      title: "Lecture Slides - Week 5",
      description: "Slides on Linear Algebra.",
      link: "https://example.com/slides",
      type: "assignment",
      status: "active"
    });

    console.log("Seeding complete");
  } else {
    console.log("Seed data already exists");
  }
}

seed().catch(console.error);
