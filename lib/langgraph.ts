// Consider this as our AI file. Anything related to AI related to our application goes in here.

import { ChatOpenAI } from "@langchain/openai";

const initialiseModel = () => {
    const model = new ChatOpenAI({
        model: "gpt-4o-mini",
        temperature: 0,
        maxTokens: undefined,
        timeout: undefined,
        maxRetries: 2,
        apiKey: process.env.OPENAI_API_KEY,
        // baseUrl: "...",
        // organization: "...",
        // other params...
    })
}