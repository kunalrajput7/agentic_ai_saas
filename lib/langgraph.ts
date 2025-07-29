// Consider this as our AI file. Anything related to AI related to our application goes in here.
// Here we will implemenet everything.

import { ChatAnthropic } from "@langchain/anthropic";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import wxflows from "@wxflows/sdk/langchain";
import {
    END,
    MessagesAnnotation,
    START,
    StateGraph,
} from "@langchain/langgraph"
import SYSTEM_MESSAGE from "@/constants/systemsMessage";
import { SystemMessage } from "@langchain/core/messages";
import { ChatPromptTemplate, MessagesPlaceholder } from "@langchain/core/prompts";


// This is a trimmer function that manages the coversation history
const trimmer = trimMessages({
    maxTokens: 10,
    stategy: "last",
    tokenCounter: (msgs: string | any[]) => msgs.length,
    includeSystem: true,
    allowPartial: false,
    startOn: "human",
});

// Here we will connect to the wxflows agentic tool framework.
const toolClient = new wxflows({
    endpoint: process.env.WXFLOWS_ENDPOINT || "",
    apikey: process.env.WXFLOWS_APIKEY,
});

// Then we will retrieve all the tools that we deployed
const tools = await toolClient.lcTools;
const toolNode = new ToolNode(tools);


// Here we will bind all the tools from our wxflows to the LLM model.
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

                    if (usage) {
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
};


// Now lets create a workflow.

const createWorkflow = () => {

    const model = initialiseModel();

    // now we will create a state graph - this is a graph of flow of the LLM -> Decisions till we get an answer -> Then in this graph we have all the nodes. These nodes are the toolNodes. Our tools.

    // Here every node works as an agent, and we also give this workflow a proper system message.
    const stateGraph = new StateGraph(MessagesAnnotation).addNode(
        'agent',
        async (state) => {

            // This is our system message content.
            const systemContent = SYSTEM_MESSAGE;

            // here we create a chat/prompt temple.
            const promptTemplate = ChatPromptTemplate.fromMessages([
                new SystemMessage(systemContent, {
                    cache_control: {type: "ephemeral"}, // This sets a cache breakpoint (max number of breakpoint we can set is 4. Different of different LLMs)
                }),
                new MessagesPlaceholder("messages"),
            ]);

            const trimmedMessages = await trimmer.invoke(state.messages);
        }
    );


};