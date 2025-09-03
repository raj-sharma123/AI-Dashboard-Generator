
import { GoogleGenAI, Type } from "@google/genai";
import type { DashboardConfig, KpiSuggestion } from '../types';

const getApiKey = (): string => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API_KEY environment variable not set.");
  }
  return apiKey;
};

const ai = new GoogleGenAI({ apiKey: getApiKey() });

const schema = {
  type: Type.OBJECT,
  properties: {
    summary: {
      type: Type.STRING,
      description: "A concise, 1-2 paragraph summary of key insights from the data. Highlight trends, outliers, or important distributions. The summary should be written in markdown format.",
    },
    charts: {
      type: Type.ARRAY,
      description: "An array of 3 to 6 chart configurations for the dashboard. Choose charts that best represent the data.",
      items: {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: "A descriptive title for the chart (e.g., 'Total Sales by Region')."
          },
          chartType: {
            type: Type.STRING,
            description: "The type of chart. Choose from 'BAR', 'PIE', 'LINE', 'SCATTER', 'STAT'."
          },
          xAxisKey: {
            type: Type.STRING,
            description: "REQUIRED for BAR, LINE, SCATTER. The data key/column for the x-axis (categorical/independent variable)."
          },
          yAxisKey: {
            type: Type.STRING,
            description: "REQUIRED for BAR, LINE, SCATTER. The data key/column for the y-axis (numerical/dependent variable)."
          },
          dataKey: {
            type: Type.STRING,
            description: "REQUIRED for PIE or STAT. The data key for the values (e.g., sector values for PIE, the number for STAT)."
          },
          nameKey: {
            type: Type.STRING,
            description: "REQUIRED for PIE. The data key for the labels (e.g., sector names for PIE)."
          },
          aggregation: {
            type: Type.STRING,
            description: "Optional. If data needs aggregation, specify the method: 'SUM', 'COUNT', or 'AVERAGE'."
          },
          aggregationKey: {
            type: Type.STRING,
            description: "Required if aggregation is used. The key/column to perform the aggregation on (e.g., the 'Sales' column for a SUM)."
          },
          explanation: {
            type: Type.STRING,
            description: "A brief, one-sentence explanation of what this chart shows and why it's useful."
          }
        },
        required: ["title", "chartType", "explanation"]
      }
    }
  },
  required: ["summary", "charts"]
};

const kpiSchema = {
    type: Type.OBJECT,
    properties: {
        kpis: {
            type: Type.ARRAY,
            description: "An array of 2 to 4 relevant Key Performance Indicator (KPI) suggestions based on the data.",
            items: {
                type: Type.OBJECT,
                properties: {
                    name: {
                        type: Type.STRING,
                        description: "The name of the KPI (e.g., 'Average Revenue per User')."
                    },
                    calculation: {
                        type: Type.STRING,
                        description: "A human-readable formula or description of how to calculate the KPI from the data columns (e.g., 'SUM(sales) / COUNT(DISTINCT user_id)')."
                    },
                    explanation: {
                        type: Type.STRING,
                        description: "A brief, one-sentence explanation of why this KPI is valuable for this dataset."
                    }
                },
                required: ["name", "calculation", "explanation"]
            }
        }
    },
    required: ["kpis"]
};


export const generateDashboardConfiguration = async (csvData: string): Promise<DashboardConfig> => {
  const sampleData = csvData.split('\n').slice(0, 50).join('\n'); // Send a sample to avoid large payloads

  const prompt = `
    You are an expert data analyst and business intelligence professional. Your task is to analyze the following dataset and generate a configuration for a comprehensive and insightful dashboard.

    Dataset (CSV format):
    ---
    ${sampleData}
    ---

    Based on this data, please generate a valid JSON object that adheres to the provided schema. The dashboard should include a mix of chart types that are most appropriate for the given data columns. For any charts that require aggregation (like summing sales by category, or counting occurrences), you must specify the 'aggregation' and 'aggregationKey' properties. For a 'STAT' chart, calculate a single important metric like total count, total sum, or average of a key column.
  `;
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    });

    const jsonString = response.text.trim();
    const parsedConfig = JSON.parse(jsonString);

    // Basic validation
    if (!parsedConfig.summary || !Array.isArray(parsedConfig.charts)) {
      throw new Error("Invalid configuration format received from AI.");
    }

    return parsedConfig as DashboardConfig;

  } catch (error) {
    console.error("Error generating dashboard configuration:", error);
    throw new Error("The AI failed to generate a dashboard. Please check the data format or try again.");
  }
};

export const generateKpiSuggestions = async (csvData: string): Promise<KpiSuggestion[]> => {
    const sampleData = csvData.split('\n').slice(0, 50).join('\n');

    const prompt = `
        You are an expert business analyst. Based on the following dataset, suggest 2 to 4 relevant Key Performance Indicators (KPIs).
        For each KPI, provide its name, how it could be calculated from the available columns, and a brief explanation of its business value.
        Focus on common and impactful business metrics that can be derived from the provided data columns.

        Dataset (CSV format):
        ---
        ${sampleData}
        ---

        Generate a valid JSON object that adheres to the provided schema.
    `;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: kpiSchema,
            },
        });

        const jsonString = response.text.trim();
        const parsedResult = JSON.parse(jsonString);

        if (!parsedResult.kpis || !Array.isArray(parsedResult.kpis)) {
            throw new Error("Invalid KPI suggestions format received from AI.");
        }

        return parsedResult.kpis as KpiSuggestion[];

    } catch (error) {
        console.error("Error generating KPI suggestions:", error);
        // Return empty array on failure to not break the UI
        return [];
    }
};
