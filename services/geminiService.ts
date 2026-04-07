
import { GoogleGenAI, Type } from "@google/genai";
import { ExtractionResponse } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || "" });

export const extractTableFromImage = async (base64Image: string): Promise<ExtractionResponse> => {
  const model = "gemini-3-flash-preview";
  
  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        parts: [
          {
            text: `Carefully analyze this image and extract the table structure with high precision.
            
            For every cell (header or body):
            1. Extract the text content exactly as it appears.
            2. Detect visual styles with extreme care:
               - fontFamily (standard fonts like Arial, Calibri, etc.)
               - fontSize (integer)
               - bold (boolean)
               - italic (boolean)
               - alignment ('left', 'center', 'right')
               - color (hex code for the text)
               - backgroundColor (hex code for the cell background. This is CRITICAL. If a cell has any background color, you must identify it precisely).
            3. CRITICAL: If a cell is merged (covers multiple rows or columns), provide "rowSpan" and "colSpan" as integers.
            4. CRITICAL: If a cell contains a graphic element (icon, logo, photo, or drawing), you MUST provide its exact bounding box as "imageBox": [ymin, xmin, ymax, xmax] using normalized coordinates (0 to 1000). 
            
            Ensure the grid structure (rows and columns) is perfectly maintained. Return valid JSON only.`
          },
          {
            inlineData: {
              mimeType: "image/png",
              data: base64Image.split(',')[1]
            }
          }
        ]
      }
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          table: {
            type: Type.OBJECT,
            properties: {
              headers: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    text: { type: Type.STRING },
                    imageBox: { type: Type.ARRAY, items: { type: Type.NUMBER } },
                    rowSpan: { type: Type.INTEGER },
                    colSpan: { type: Type.INTEGER },
                    style: {
                      type: Type.OBJECT,
                      properties: {
                        fontFamily: { type: Type.STRING },
                        fontSize: { type: Type.NUMBER },
                        bold: { type: Type.BOOLEAN },
                        italic: { type: Type.BOOLEAN },
                        color: { type: Type.STRING },
                        backgroundColor: { type: Type.STRING },
                        alignment: { type: Type.STRING, enum: ['left', 'center', 'right'] }
                      }
                    }
                  },
                  required: ["text"]
                }
              },
              rows: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    cells: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          text: { type: Type.STRING },
                          imageBox: { type: Type.ARRAY, items: { type: Type.NUMBER } },
                          rowSpan: { type: Type.INTEGER },
                          colSpan: { type: Type.INTEGER },
                          style: {
                            type: Type.OBJECT,
                            properties: {
                              fontFamily: { type: Type.STRING },
                              fontSize: { type: Type.NUMBER },
                              bold: { type: Type.BOOLEAN },
                              italic: { type: Type.BOOLEAN },
                              color: { type: Type.STRING },
                              backgroundColor: { type: Type.STRING },
                              alignment: { type: Type.STRING, enum: ['left', 'center', 'right'] }
                            }
                          }
                        },
                        required: ["text"]
                      }
                    }
                  }
                }
              }
            }
          },
          confidence: { type: Type.NUMBER }
        }
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("No data returned from AI");
  
  return JSON.parse(text) as ExtractionResponse;
};
