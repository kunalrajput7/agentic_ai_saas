// Consider this as our AI file. Anything related to AI related to our application goes in here.
// Here we will implemenet everything.

import { ChatAnthropic } from "@langchain/anthropic";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import wxflows from "@wxflows/sdk/langchain";
import {
    END,
    MemorySaver,
    MessagesAnnotation,
    START,
    StateGraph,
} from "@langchain/langgraph"
import SYSTEM_MESSAGE from "@/constants/systemsMessage";
import { AIMessage, BaseMessage, HumanMessage, SystemMessage, trimMessages } from "@langchain/core/messages";
import { ChatPromptTemplate, MessagesPlaceholder } from "@langchain/core/prompts";
// import { threadId } from "worker_threads";


// This is a trimmer function that manages the coversation history
const trimmer = trimMessages({
    maxTokens: 10,
    strategy: "last",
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

// Here we define a function that determines whether to continue or not.
function shouldContinue(state: typeof MessagesAnnotation.State) {
    const messages = state.messages;
    const lastMessage = messages[messages.length - 1] as AIMessage;

    // check if the messages has a tool call in it. if te llm makes a tool call, then we route to the "tools" node
    if (lastMessage.tool_calls?.length) {
        return "tools";
    }

    // if the last message is a tool message, route back to the agent.
    if (lastMessage.content && lastMessage._getType() == "tool") {
        return "agent";
    }

    // Otherwise, we stop and reply to the user.
    return END;

}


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
                    cache_control: { type: "ephemeral" }, // This sets a cache breakpoint (max number of breakpoint we can set is 4. Different of different LLMs)
                }),
                new MessagesPlaceholder("messages"),
            ]);

            const trimmedMessages = await trimmer.invoke(state.messages);

            // Now we format the prompt with the current messages
            const prompt = await promptTemplate.invoke({ messages: trimmedMessages });

            // Generate a response using the model
            const response = await model.invoke(prompt);

            // Now finally we return the response and the updated state:
            return { messages: [...state.messages, response], tool_calls: [] }
        }
    ).addEdge(START, "agent")
        .addNode("tools", toolNode)
        .addConditionalEdges("agent", shouldContinue)
        .addEdge("tools", "agent");

    return stateGraph;
};

// Now we perform the submit question function, where we will be also perform CACHING. so that we dont use new tokens for every prompt we add. This helps alot to save money!!! This is the non-caching method below. And below that, the caching method.

// without caching implementation:

// export async function submitQuestion(messages: BaseMessage[], chatId: string) {

//     const workflow = createWorkflow();

//     // Create a check point to save the state of the conversation. Here the LLM knows who's chat is who's according to the chat ID. 
//     // At the top where we mentioned the cache_control: ephemeral, now this check points allows us to use it here.
//     const checkpointer = new MemorySaver();
//     const app = workflow.compile({ checkpointer });


//     // Now we run the graph and stream.
//     const stream = await app.streamEvents(
//         {
//             messages
//         },
//         {
//             version: 'v2',
//             configurable: {
//                 // Here we also pass the thead ID, because by default it does not know which chat is which
//                 thread_id: chatId
//             },
//             streamMode: 'messages',
//             runId: chatId,

//         },
//     );

//     return stream;
// };


function addCachingHeaders(messages: BaseMessage[]): BaseMessage[] {
    // Rules for caching headers for turn-by-turn conversations.
    // 1. Cache the first SYSTEM message
    // 2. Cache the LAST message
    // 3. Cache the second to last HUMAN message

    if (!messages.length) return messages;
    // Create a copy of messages to avoid mutating the original
    const cachedMessages = [...messages];

    // Helper to add cache control
    const addCache = (message: BaseMessage) => {
        message.content = [
            {
                type: "text",
                text: message.content as string,
                cache_control: { type: "ephemeral" },
            },
        ];
    };

    // The system message is already cached above.
    // Now we cache the last message.
    console.log("Cachine last message!");
    addCache(cachedMessages.at(-1)!);

    // Now find and cache the second to last human message.
    let humanCount = 0;
    for (let i = cachedMessages.length - 1; i >= 0; i--) {
        if (cachedMessages[i] instanceof HumanMessage) {
            humanCount++;
            if (humanCount === 2) {
                console.log("Caching second-to-last human message");
                addCache(cachedMessages[i]);
                break;
            }
        }
    }

    return cachedMessages;

}

// With Caching method.
export async function submitQuestion(messages: BaseMessage[], chatId: string) {

    const workflow = createWorkflow();

    // 👇 Trim the message list before even passing it into the workflow
    const trimmed = await trimmer.invoke(messages);

    // Add caching headers to trimmed messages
    const cachedMessages = addCachingHeaders(trimmed);
    console.log("Messages: ", cachedMessages);


    // Create a check point to save the state of the conversation. Here the LLM knows who's chat is who's according to the chat ID. 
    // At the top where we mentioned the cache_control: ephemeral, now this check points allows us to use it here.
    const checkpointer = new MemorySaver();
    const app = workflow.compile({ checkpointer });


    // Now we run the graph and stream.
    const stream = await app.streamEvents(
        {
            messages: cachedMessages,
        },
        {
            version: 'v2',
            configurable: {
                // Here we also pass the thead ID, because by default it does not know which chat is which
                thread_id: chatId
            },
            streamMode: "custom",
            runId: chatId,

        },
    );

    return stream;
};


