import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import "dotenv/config";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Route for Stackby
  app.post("/api/stackby", async (req, res) => {
    const { firstName, email, wantsToRide } = req.body;
    
    const apiKey = process.env.STACKBY_API_KEY;
    const stackId = process.env.STACKBY_STACK_ID;
    const tableName = process.env.STACKBY_TABLE_NAME;

    if (!apiKey || !stackId || !tableName) {
      console.error("Missing Stackby configuration");
      return res.status(500).json({ error: "Stackby configuration missing on server" });
    }

    try {
      const response = await fetch(`https://api.stackby.com/v1/rowsqry/${stackId}/${tableName}`, {
        method: 'POST',
        headers: {
          'api-key': apiKey,
          'Content-Type': 'application/json'
        },
        // Stackby expects an array of objects
        body: JSON.stringify([{
          "First Name": firstName,
          "Email": email,
          "Ride the Wave": wantsToRide ? "Yes" : "No"
        }])
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Stackby API error:", errorText);
        return res.status(response.status).json({ error: "Failed to send to Stackby" });
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Stackby request failed:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
