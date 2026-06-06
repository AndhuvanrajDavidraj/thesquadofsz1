import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini Client
const apiKey = process.env.GEMINI_API_KEY;
const ai = apiKey ? new GoogleGenAI({
  apiKey: apiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
}) : null;

// API endpoint for Business Booster Ideas
app.post("/api/gemini/ideas", async (req, res) => {
  try {
    if (!ai) {
      return res.status(500).json({ 
        error: "GEMINI_API_KEY environment variable is not configured. Please locate or set it in the Settings > Secrets configuration panel." 
      });
    }

    const { category, currentCatalog, description } = req.body;

    const systemPrompt = `You are an elite, highly pragmatic business consultant and operations expert specializing in two-wheeler and three-wheeler automotive aftermarket systems, parts, and accessories distribution networks (South Zone regional TVS network context). 
Your task is to generate 4 high-impact, actionable, and innovative business growth / operational improvement ideas specifically designed to boost sales, streamline stock holding, or optimize retailer relationships for the chosen product category.

Strict Guidelines:
1. Provide exactly 4 ideas.
2. Maintain a highly professional, pragmatic, and objective tone. No hype or buzzwords.
3. Every idea must have:
   - A short, punchy title.
   - An icon keyword (choose from: TRENDING_UP, TARGET, SHIELD, DOLLAR, AWARD, ACTIVITY, USERS, TRUCK, REPEAT).
   - A 1-2 sentence description explaining the concrete execution steps.
   - An estimated revenue/efficiency impact level.
4. Output response must strictly be valid JSON matching the exact schema specified.`;

    const prompt = `Give me 4 realistic and impactful business improvement and sales expansion ideas for:
Product Category Tag: ${category}
Catalogue Name: ${currentCatalog}
Description of Catalogue Content: ${description}

Format your response as a JSON array of 4 objects, where each object has these exact fields:
- title (string)
- icon (string, must be one of: TRENDING_UP, TARGET, SHIELD, DOLLAR, AWARD, ACTIVITY, USERS, TRUCK, REPEAT)
- execution (string)
- impact (string, e.g. "+15% Sales Opportunity", "Reduces local storage overhead by 10%", or similar metric-driven estimation)`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: "A punchy, professional title of the business idea" },
              icon: { type: Type.STRING, description: "One of: TRENDING_UP, TARGET, SHIELD, DOLLAR, AWARD, ACTIVITY, USERS, TRUCK, REPEAT" },
              execution: { type: Type.STRING, description: "1-2 sentence detailed instruction on how to execute the idea" },
              impact: { type: Type.STRING, description: "Expected financial or operational metric improvement" }
            },
            required: ["title", "icon", "execution", "impact"]
          }
        }
      }
    });

    const text = response.text;
    const parsed = JSON.parse(text || "[]");
    return res.json({ success: true, ideas: parsed });

  } catch (error: any) {
    console.error("Gemini API error:", error);
    return res.status(500).json({ error: error?.message || "Internal server error while calling Gemini API" });
  }
});

// Serve static files in production / mounting Vite in dev
async function start() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] TVS South Zone Portal listening on port ${PORT}`);
  });
}

start();
