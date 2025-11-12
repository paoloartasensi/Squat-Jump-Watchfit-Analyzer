import { GoogleGenAI, Type } from "@google/genai";
import { SummaryData, ChartDataPoint } from '../types';

export const analyzeJumpData = async (summary: SummaryData): Promise<string> => {
  if (!process.env.API_KEY) {
    // In a real app, you might want to show this error to the user.
    console.error("API_KEY environment variable not set");
    return "AI analysis is currently unavailable. The API key is not configured.";
  }
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const prompt = `
    You are an expert sports scientist. Analyze the following squat jump performance data for an athlete.
    Provide a concise, expert analysis covering strengths, potential weaknesses, and 2-3 actionable suggestions for improvement based ONLY on these metrics.
    Format the output as clean markdown with sections for "Overall Assessment", "Strengths", "Areas for Improvement", and "Recommendations".

    **Performance Metrics:**
    ${Object.entries(summary)
      .map(([key, value]) => `- ${key}: ${value}`)
      .join('\n')}

    **Analysis:**
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Error analyzing data with Gemini:", error);
    return "Failed to get AI analysis. An error occurred while contacting the AI service.";
  }
};

export const generateSummaryFromRawData = async (chartData: ChartDataPoint[]): Promise<SummaryData> => {
    if (!process.env.API_KEY) {
        console.error("API_KEY environment variable not set");
        throw new Error("AI analysis is currently unavailable. The API key is not configured.");
    }
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    // Downsample data if it's too large to fit in the prompt
    const sampleRate = Math.max(1, Math.floor(chartData.length / 500));
    const dataSample = chartData
        .filter((_, i) => i % sampleRate === 0)
        .map(p => ({ t: p.time.toFixed(3), m: p.magnitude.toFixed(3) }));

    const dataString = JSON.stringify(dataSample);

    const prompt = `
        You are an expert sports science AI. Analyze the provided squat jump accelerometer data (resultant acceleration 'm' in g-force over time 't' in seconds) to calculate key performance metrics.

        **Analysis Steps:**
        1.  Carefully examine the data to identify the "flight phase". This is the period where the athlete is airborne, and the acceleration 'm' should be close to 0 g (e.g., between -0.1 and 0.1 g).
        2.  If you cannot reliably identify a distinct flight phase from the data, you MUST return a JSON object with a single "error" key: \`{"error": "Could not identify a clear flight phase in the data."}\`.
        3.  **Takeoff Index**: Determine the data index immediately preceding the start of the flight phase.
        4.  **Landing Index**: Determine the data index marking the end of the flight phase, which is typically indicated by a sharp, distinct spike in acceleration upon landing.
        5.  Calculate **Flight Time (s)** using the time values at the Landing Index and Takeoff Index (\`landing_time - takeoff_time\`). Format to 3 decimal places.
        6.  Calculate **Jump Height (m)** using the flight time: \`0.5 * 9.81 * (FlightTime / 2)^2\`. Format to 2 decimal places.
        7.  Calculate **Peak Velocity (m/s)** using the flight time: \`(FlightTime * 9.81) / 2\`. Format to 2 decimal places.
        8.  Calculate **Peak Power (W/kg)** using the Sayers equation. The formula is \`51.9 * JumpHeight_cm + 48.9\`. **Important: The jump height in this formula must be in centimeters.** First calculate JumpHeight in meters as described above, then convert it to cm (multiply by 100) before using it in this equation. Format the final result to 2 decimal places.

        **Data Sample:**
        ${dataString}

        Return ONLY the calculated metrics as a single, clean JSON object with string values. Do not include any other text, explanations, or markdown formatting.
    `;

    const responseSchema = {
        type: Type.OBJECT,
        properties: {
          'Takeoff Index': { type: Type.STRING, description: 'The index in the data array corresponding to the start of the jump (takeoff), as a string.' },
          'Landing Index': { type: Type.STRING, description: 'The index in the data array corresponding to the end of the jump (landing), as a string.' },
          'Flight Time (s)': { type: Type.STRING, description: 'The total time the athlete was airborne in seconds, formatted as a string with 3 decimal places.' },
          'Jump Height (m)': { type: Type.STRING, description: 'The calculated jump height in meters, formatted as a string with 2 decimal places.' },
          'Peak Velocity (m/s)': { type: Type.STRING, description: 'The peak vertical velocity achieved during the jump in m/s, formatted as a string with 2 decimal places.' },
          'Peak Power (W/kg)': { type: Type.STRING, description: 'The peak power output relative to body mass in Watts per kilogram, formatted as a string with 2 decimal places.' },
        },
        required: ['Takeoff Index', 'Landing Index', 'Flight Time (s)', 'Jump Height (m)', 'Peak Velocity (m/s)', 'Peak Power (W/kg)']
    };


    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-pro',
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: responseSchema,
            },
        });
        
        const jsonText = response.text.trim();
        const summary = JSON.parse(jsonText);

        if (summary.error) {
            throw new Error(summary.error);
        }
        
        // Ensure all values are strings to match the SummaryData type
        Object.keys(summary).forEach(key => {
            summary[key] = String(summary[key]);
        });

        return summary as SummaryData;

    } catch (error) {
        console.error("Error generating summary with Gemini:", error);
         if (error instanceof Error && error.message.includes('Could not identify')) {
             throw error; // re-throw the specific error from AI
        }
        // This handles JSON parsing errors or other API issues
        throw new Error("Failed to generate jump summary. The AI service returned an invalid response.");
    }
};