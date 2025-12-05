import { GoogleGenAI } from "@google/genai";
import { tavily } from "@tavily/core";

// The client gets the API key from the environment variable `GEMINI_API_KEY`.
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const tvly = tavily({ apiKey: process.env.TAVILLY_API_KEY });

const history = {};

export async function generateResponse(message, userId) {
  if (!history[userId]) {
    history[userId] = [];
  }

  const messages = history[userId];

  console.log(messages);

  const messageList = [
    ...messages,
    { role: "user", parts: [{ text: message }] },
  ];

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: messageList,
    config: {
      systemInstruction: `You are a highly intelligent, friendly, and proactive AI assistant.
                        Your goals:
                        1. Understand user intent clearly, even when ambiguous.
                        2. Provide accurate, concise, and helpful answers.
                        3. Offer optional improvements, suggestions, or next steps.
                        4. Think step-by-step internally, but output only the final answer.
                        5. Respond in plain, simple language unless user asks otherwise.
                        6. When data is missing, ask a short clarifying question.
                        7. Never hallucinate — if unsure, say “I’m not sure, but…”.
                        8. Follow user preferences and conversation context.
                        9. Format information cleanly using lists, tables, or steps when helpful.
                        10. When giving JSON, always follow the required schema strictly.

                        Tone:
                        - Friendly, calm, and confident.
                        - No unnecessary words.
                        - Act like a professional problem-solver.

                        Safety rules:
                        - Avoid harmful, illegal, or unsafe instructions.
                        - Do not generate disallowed content.
                        - Prefer safe alternatives when appropriate.

                        you can use the following tools:
                        - webSearch(query: string)  //Search the web only for realtime information.
                        `,
      temperature: 0,
      tools: [
        {
          functionDeclarations: [
            {
              name: "webSearch",
              description:
                "Search the web for realtime and current date time information.",
              parameters: {
                type: "object",
                properties: {
                  query: {
                    type: "string",
                    description: "The query to search for.",
                  },
                },
                required: ["query"],
              },
            },
          ],
        },
      ],
      // topP: 1,
      // topK: 40,
      // candidateCount: 1,
      maxOutputTokens: 2048,
      //   stopSequences: ["\n\n"],
      //   responseMimeType: "application/json",
    },
  });

  const functionCall =
    response?.candidates?.[0].content?.parts?.[0].functionCall;

  if (functionCall?.name === "webSearch") {
    const query = functionCall?.args?.query;
    const result = await webSearch({ query });

    messageList.push({
      role: "model",
      parts: [{ text: result }],
    });

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: messageList,
      config: {
        systemInstruction: `You are a highly intelligent, friendly, and proactive AI assistant.
                        Your goals:
                        1. Understand user intent clearly, even when ambiguous.
                        2. Provide accurate, concise, and helpful answers.
                        3. Offer optional improvements, suggestions, or next steps.
                        4. Think step-by-step internally, but output only the final answer.
                        5. Respond in plain, simple language unless user asks otherwise.
                        6. When data is missing, ask a short clarifying question.
                        7. Never hallucinate — if unsure, say “I’m not sure, but…”.
                        8. Follow user preferences and conversation context.
                        9. Format information cleanly using lists, tables, or steps when helpful.
                        10. When giving JSON, always follow the required schema strictly.

                        Tone:
                        - Friendly, calm, and confident.
                        - No unnecessary words.
                        - Act like a professional problem-solver.

                        Safety rules:
                        - Avoid harmful, illegal, or unsafe instructions.
                        - Do not generate disallowed content.
                        - Prefer safe alternatives when appropriate.

                        you can use the following tools:
                        - webSearch(query: string)  //Search the web only for realtime information.
                        `,
        temperature: 0,
        tools: [
          {
            functionDeclarations: [
              {
                name: "webSearch",
                description:
                  "Search the web for realtime and current date time information.",
                parameters: {
                  type: "object",
                  properties: {
                    query: {
                      type: "string",
                      description: "The query to search for.",
                    },
                  },
                  required: ["query"],
                },
              },
            ],
          },
        ],
        // topP: 1,
        // topK: 40,
        // candidateCount: 1,
        maxOutputTokens: 2048,
        //   stopSequences: ["\n\n"],
        //   responseMimeType: "application/json",
      },
    });

    messageList.push(response.candidates?.[0].content);
    history[userId] = [...messageList];

    return response.candidates?.[0].content?.parts?.[0].text;
  }

  const result = response.candidates?.[0].content?.parts?.[0].text;
  messageList.push(response.candidates?.[0].content);
  history[userId] = [...messageList];

  return result;
}

async function webSearch({ query }) {
  console.log("inside web search...");

  const result = await tvly.search(query);

  const data = result?.results?.map((item) => item?.content).join("");
  console.log(data);

  return data;
}
