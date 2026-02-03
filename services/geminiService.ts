import { GoogleGenAI, Type } from "@google/genai";
import { PuzzleData } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

/**
 * Generates the text content (story, title, question) first,
 * then uses the visual description to generate an image.
 */
export const generatePuzzle = async (customTheme: string): Promise<PuzzleData> => {
  if (!apiKey) {
    throw new Error("API Key is missing. Please check your configuration.");
  }

  // Step 1: Generate Text Content
  const textResponse = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Create a puzzle concept for a 5-year-old boy about: "${customTheme}".
    The output must be a JSON object with these fields:
    1. title: A short, fun title (max 5 words).
    2. story: A very short, exciting story (2-3 sentences max) appropriate for a 5-year-old.
    3. parentQuestion: A specific question a parent can ask the child about the image to build observation skills (e.g., "Can you count the red flowers?").
    4. visualDescription: A highly detailed description of a scene suitable for an image generator. It should describe a cute, colorful, cartoon-style illustration with clear outlines and vibrant colors.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          story: { type: Type.STRING },
          parentQuestion: { type: Type.STRING },
          visualDescription: { type: Type.STRING },
        },
        required: ["title", "story", "parentQuestion", "visualDescription"],
      },
    },
  });

  const textData = JSON.parse(textResponse.text || '{}');

  // Step 2: Generate Image
  // Using gemini-2.5-flash-image for generation.
  // We append style markers to the prompt to ensure consistency.
  const imageResponse = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        {
          text: `${textData.visualDescription}. Digital art, children's book illustration style, vibrant colors, soft lighting, 4k resolution, high quality, masterpiece.`
        }
      ]
    },
    config: {
      // responseMimeType is not supported for image generation models
      // We rely on the model default 1:1 aspect ratio or can specify it in imageConfig if needed, but 1:1 is default.
    }
  });

  let imageBase64 = '';
  // Iterate through parts to find the image data
  for (const part of imageResponse.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      imageBase64 = part.inlineData.data;
      break;
    }
  }

  if (!imageBase64) {
    throw new Error("Failed to generate image.");
  }

  return {
    title: textData.title,
    story: textData.story,
    parentQuestion: textData.parentQuestion,
    visualDescription: textData.visualDescription,
    imageBase64: imageBase64,
  };
};
