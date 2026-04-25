import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function analyzePhishingImage(base64Image: string, mimeType: string): Promise<AnalysisResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error("Missing API Key. Please open the .env file and set GEMINI_API_KEY to your real API key.");
  }

  const prompt = `
    You are an expert Cybersecurity Analyst specializing in Phishing Detection and Visual Mimicry.
    Analyze the provided screenshot of a website, email, or login page.
    
    1. EXTRACT all visible text using OCR.
    2. CHECK logos and branding against known official templates.
    3. ANALYZE layout for inconsistencies, poor design, or alignment issues common in phishing kits.
    4. SCAN for urgency cues (e.g., "Account suspended", "Action required immediately").
    5. IDENTIFY suspicious links, misspellings, or domain-spoofing hints.
    
    Return a detailed JSON analysis matching the structured schema.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: {
      parts: [
        { inlineData: { data: base64Image.split(',')[1], mimeType } },
        { text: prompt }
      ]
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        required: ["verdict", "confidence", "scoreBreakdown", "anomalies", "extractedText", "recommendations", "summary"],
        properties: {
          verdict: { type: Type.STRING, enum: ["Legitimate", "Phishing", "Suspicious"] },
          confidence: { type: Type.NUMBER, description: "0 to 1 probability" },
          scoreBreakdown: {
            type: Type.OBJECT,
            required: ["visualAesthetic", "brandingConsistency", "textUrgency", "urlAuthenticity"],
            properties: {
              visualAesthetic: { type: Type.NUMBER },
              brandingConsistency: { type: Type.NUMBER },
              textUrgency: { type: Type.NUMBER },
              urlAuthenticity: { type: Type.NUMBER }
            }
          },
          anomalies: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              required: ["type", "description", "severity"],
              properties: {
                type: { type: Type.STRING, enum: ["Branding", "Layout", "Textual", "Technical"] },
                description: { type: Type.STRING },
                severity: { type: Type.STRING, enum: ["High", "Medium", "Low"] },
                locationHints: { type: Type.STRING }
              }
            }
          },
          extractedText: { type: Type.STRING },
          recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
          summary: { type: Type.STRING }
        }
      }
    }
  });

  if (!response.text) {
    throw new Error("No analysis result generated");
  }

  return JSON.parse(response.text);
}
