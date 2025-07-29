// Consider this as our AI file. Anything related to AI related to our application goes in here.

import {ChatAnthropic} from "@langchain/anthropic";
import {ToolNode} from "@langchain/langgraph/prebuilt";
import wxflows from "@wxflows/sdk/langchain";


// Here we will connect to the wxflows agentic tool framework.
const toolClient = new wxflows({
    endpoint: process.env.WXFLOWS_ENDPOINT || "",
    apikey: process.env.WXFLOWS_APIKEY,
});

// Then we will retrieve all the tools
const tools = await toolClient.lcTools;
const toolNode = new ToolNode(tools);



const initialiseModel = () => {
    const model = new ChatAnthropic({
        modelName: "claude-3-5-sonnet-20241022",
        anthropicApiKey: process.env.ANTHROPIC_API_KEY,
        temperature: 0.7,
        maxTokens: 4096,
        streaming: true, // We enable this for SSE

        // We will also be using prompt caching here.

        clientOptions: {
            defaultHeaders: {
                "anthropic-beta": "prompt-caching-2024-07-31",
            },
        },
         
        callbacks: [
            {
                handleLLMStart: async () => {
                    console.log("Starting LLM Call!");
                },

                handleLLMEnd: async (output) => {
                    console.log("End LLM Call", output);
                    const usage = output.llmOutput?.usage;

                    if(usage) {
                        // console.log("Token Usage: ", {
                        //     input_tokens: usage.input_tokens,
                        //     output_tokens: usage.output_tokens,
                        //     total_tokens: usage.input_tokens + usage.output_tokens,
                        //     cache_creation_input_tokens: usage.cache_creation_input_tokens || 0,
                        //     cache_read_input_tokens: usage.cache_read_input_tokens || 0,
                        // });
                    }

                    // handleLLMNewToken: async (token: string) => {
                    //     console.log("New token: ", token);
                    // }
                },
            }
        ],
    }).bindTools(tools);

    return model;
}