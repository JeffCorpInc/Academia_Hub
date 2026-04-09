import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Express } from "express";
import session from "express-session";
import pgSession from "connect-pg-simple";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { storage } from "./storage";
import { User as SelectUser } from "@shared/schema";
import { usersTable } from "@shared/schema";
import { authStorage } from "./replit_integrations/auth";
import { pool } from "./db";

const scryptAsync = promisify(scrypt);

const PgStore = pgSession(session);

export function setupAuth(app: Express) {
  const sessionSettings: session.SessionOptions = {
    secret: process.env.SESSION_SECRET || "super secret session secret",
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 30 * 24 * 60 * 60 * 1000 }, // 30 days
    store: new PgStore({
      pool,
      createTableIfMissing: true,
    }),
  };

  if (app.get("env") === "production") {
    app.set("trust proxy", 1);
  }

  app.use(session(sessionSettings));
  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new LocalStrategy(async (username, password, done) => {
      try {
        const user = await storage.getUserByUsername(username);
        if (!user) {
          return done(null, false, { message: "Incorrect username." });
        } else {
          const isValid = await comparePasswords(password, user.password);
          if (!isValid) {
            return done(null, false, { message: "Incorrect password." });
          } else {
            return done(null, user);
          }
        }
      } catch (err) {
        return done(err);
      }
    }),
  );

  passport.serializeUser((user: any, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id: any, done) => {
    try {
      // Replit Auth uses string UUIDs with hyphens
      // Local users use numeric IDs (as numbers or numeric strings)
      if (typeof id === 'string' && id.includes('-')) {
        const user = await authStorage.getUser(id);
        done(null, user);
      } else {
        const numericId = Number(id);
        if (isNaN(numericId)) {
          // Fallback if id is a string sub but doesn't have hyphens
          const user = await authStorage.getUser(id);
          return done(null, user);
        }
        const user = await storage.getUser(numericId);
        if (!user) {
          console.error("User not found for numeric ID:", numericId);
        }
        done(null, user);
      }
    } catch (err) {
      console.error("Deserialization error:", err);
      done(err);
    }
  });

  app.post("/api/login", (req, res, next) => {
    passport.authenticate("local", (err: any, user: SelectUser, info: any) => {
      if (err) { return next(err); }
      if (!user) { return res.status(401).json(info); }
      req.logIn(user, (err) => {
        if (err) { return next(err); }
        return res.status(200).json(user);
      });
    })(req, res, next);
  });

  app.post("/api/register", async (req, res, next) => {
    try {
      console.log("Registering user:", req.body.username);
      const existingUser = await storage.getUserByUsername(req.body.username);
      if (existingUser) {
        return res.status(400).json({ message: "Username already exists" });
      }

      const hashedPassword = await hashPassword(req.body.password);
      const user = await storage.createUser({
        ...req.body,
        password: hashedPassword,
      });

      console.log("User created:", user.id);
      req.login(user, (err) => {
        if (err) { 
          console.error("Login after register failed:", err);
          return next(err); 
        }
        return res.status(201).json(user);
      });
    } catch (err) {
      console.error("Registration error:", err);
      next(err);
    }
  });

  app.post("/api/logout", (req, res, next) => {
    req.logout((err) => {
      if (err) { return next(err); }
      res.sendStatus(200);
    });
  });

  app.get("/api/user", (req, res) => {
    if (!req.isAuthenticated()) {
      return res.sendStatus(401);
    }
    res.json(req.user);
  });

  app.patch("/api/user", async (req, res, next) => {
    if (!req.isAuthenticated()) {
      return res.sendStatus(401);
    }
    try {
      const { displayName, bio, avatarUrl, email, role, gender, linkedinUrl, githubUrl, websiteUrl } = req.body;
      const updated = await storage.updateUser((req.user as any).id, {
        displayName,
        bio,
        avatarUrl,
        email,
        role,
        gender,
        linkedinUrl,
        githubUrl,
        websiteUrl,
      });
      if (!updated) return res.status(404).json({ message: "User not found" });
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function comparePasswords(supplied: string, stored: string) {
  const [hashed, salt] = stored.split(".");
  const hashedPasswordBuf = Buffer.from(hashed, "hex");
  const suppliedPasswordBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  return timingSafeEqual(hashedPasswordBuf, suppliedPasswordBuf);
}
