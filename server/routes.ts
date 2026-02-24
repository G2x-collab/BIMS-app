import type { Express, Request, Response } from "express";
import { createServer, type Server } from "node:http";
import pool from "./db";

export async function registerRoutes(app: Express): Promise<Server> {
  app.get("/api/health", async (_req: Request, res: Response) => {
    try {
      const result = await pool.query("SELECT 1 as ok");
      return res.json({ status: "ok", db: result.rows[0] });
    } catch (error: any) {
      console.error("Health check DB error:", error.message);
      return res.status(500).json({ status: "error", message: error.message });
    }
  });

  app.post("/api/auth/login", async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ message: "Email and Password are required" });
      }

      if (password.length !== 8) {
        return res.status(400).json({ message: "Password must be 8 digits" });
      }

      const result = await pool.query(
        "SELECT uid, name, parent_email, parent_phone, department FROM students WHERE parent_email = $1 AND password = $2",
        [email.trim().toLowerCase(), password.trim()]
      );

      if (result.rows.length === 0) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      const student = result.rows[0];
      return res.json({
        uid: student.uid,
        name: student.name,
        department: student.department,
      });
    } catch (error: any) {
      console.error("Login error:", error.message);
      return res.status(500).json({ message: "Server error. Please try again." });
    }
  });

  app.get("/api/attendance/latest/:uid", async (req: Request, res: Response) => {
    try {
      const { uid } = req.params;

      const result = await pool.query(
        "SELECT student_uid, scanned_at, status, scan_type FROM attendance_system WHERE student_uid = $1 ORDER BY scanned_at DESC LIMIT 1",
        [uid]
      );

      if (result.rows.length === 0) {
        return res.json({ latest: null });
      }

      return res.json({ latest: result.rows[0] });
    } catch (error) {
      console.error("Latest attendance error:", error);
      return res.status(500).json({ message: "Server error" });
    }
  });

  app.get("/api/attendance/history/:uid", async (req: Request, res: Response) => {
    try {
      const { uid } = req.params;

      const result = await pool.query(
        "SELECT student_uid, scanned_at, status, scan_type FROM attendance_system WHERE student_uid = $1 ORDER BY scanned_at DESC",
        [uid]
      );

      return res.json({ history: result.rows });
    } catch (error) {
      console.error("Attendance history error:", error);
      return res.status(500).json({ message: "Server error" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
