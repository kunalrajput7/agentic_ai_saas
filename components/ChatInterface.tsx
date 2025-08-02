'use client';

import { Doc, Id } from "@/convex/_generated/dataModel";
import { useEffect, useRef, useState } from "react";
import { Button } from "./ui/button";
import { ArrowUp } from 'lucide-react';
import { ChatRequestBody, StreamMessageType } from "@/lib/types";
import { createSSEParser } from "@/lib/createSSEParser";
import { getConvexClient } from "@/lib/convex";
import { api } from "@/convex/_generated/api";
import MessageBubble from "./MessageBubble";
import WelcomeMessage from "./WelcomeMessage";




interface ChatInterfaceProps {
    chatId: Id<"chats">;
    initialMessages: Doc<"messages">[];
}

function ChatInterface({ chatId, initialMessages }: ChatInterfaceProps) {
    const [messages, setMessages] = useState<Doc<"messages">[]>(initialMessages);
    const [input, setInput] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [streamedResponses, setStreamedResponses] = useState("");
    const [currentTool, setCurrentTool] = useState<{
        name: string;
        input: unknown;
    } | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const formatToolOutput = (output: unknown): string => {
        if (typeof output === "string") return output;
        return JSON.stringify(output, null, 2);
    };

    const formatTerminalOutput = (
        tool: string,
        input: unknown,
        output: unknown,
    ) => {
        const terminalHtml = `
  <div class="bg-[#1e1e1e] text-white font-mono p-2 rounded-md my-2 overflow-x-auto whitespace-normal max-w-[600px]">
    <div class="flex items-center gap-1.5 border-b border-gray-700 pb-1">
      <span class="text-red-500">•</span>
      <span class="text-yellow-500">•</span>
      <span class="text-gray-500">•</span>
      <span class="text-gray-400 ml-1 text-sm">~/${tool}</span>
    </div>
    <div class="text-gray-400 mt-1">$ Input</div>
    <pre class="text-yellow-400 mt-0.5 whitespace-pre-wrap overflow-x-auto">${formatToolOutput(input)}</pre>
    <div class="text-gray-400 mt-2">$ Output</div>
    <pre class="text-green-400 mt-0.5 whitespace-pre-wrap overflow-x-auto">${formatToolOutput(output)}</pre>
  </div>
`;

        return `---START---\n${terminalHtml}\n---END---`;
    }

    const processStream = async (
        reader: ReadableStreamDefaultReader<Uint8Array>,
        onChunk: (chunk: string) => Promise<void>
    ) => {
        try {
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                await onChunk(new TextDecoder().decode(value));
            }
        } finally {
            reader.releaseLock();
        }
    };

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, streamedResponses]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        const trimmedInput = input.trim();
        if (!trimmedInput || isLoading) return;

        //Reset the UI state for new messages
        setInput("");
        setStreamedResponses("");
        setCurrentTool(null);
        setIsLoading(true);

        // Display the user's message instantly for better UX
        const optimisticUserMessage: Doc<"messages"> = {
            _id: `temp_${Date.now()}`,
            chatId,
            content: trimmedInput,
            role: "user",
            createdAt: Date.now(),
        } as Doc<"messages">;

        setMessages((prev) => [...prev, optimisticUserMessage]);

        // Track complete response for saving to database.
        let fullResponse = "";

        // Start streaming the response.
        try {
            const requestBody: ChatRequestBody = {
                messages: messages.map((msg) => ({
                    role: msg.role,
                    content: msg.content,
                })),
                newMessage: trimmedInput,
                chatId,
            };

            // Now, we initialize SSE connection
            const response = await fetch("/api/chat/stream", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(requestBody),
            });

            if (!response.ok) throw new Error(await response.text());
            if (!response.body) throw new Error("No response body available");

            // Now after fetching the stream, we are handling it here.
            // Here we create an SSE parser and stream reader
            const parser = createSSEParser();
            const reader = response.body.getReader();

            // Here we process the stream chunks.
            await processStream(reader, async (chunk) => {
                // parse SSE messages from the chunk
                const messages = parser.parse(chunk);

                // Now we will handle each message based on its type, we will use switch case.
                for (const message of messages) {
                    switch (message.type) {

                        case StreamMessageType.Token:
                            // Handle streaming tokens (normal text response)
                            if ("token" in message) {
                                fullResponse += message.token;
                                setStreamedResponses(fullResponse);
                            }
                            break;


                        case StreamMessageType.ToolStart:
                            // Handle start of tools execution (e.g. API calls, file operations)
                            console.log("TOOLSTART RECEIVED IN FRONTEND", message);
                            if ("tool" in message) {
                                setCurrentTool({
                                    name: message.tool,
                                    input: message.input,
                                });
                                fullResponse += formatTerminalOutput(
                                    message.tool,
                                    message.input,
                                    "Processing...",
                                );
                                console.log("STARTING TOOL ⬇️⬇️⬇️⬇️⬇️⬇️⬇️⬇️⬇️⬇️");
                                console.log("Full response now:", fullResponse); // <-- ADD THIS
                                setStreamedResponses(fullResponse);
                            }
                            break;

                        case StreamMessageType.ToolEnd:
                            // Handle completion of tool execution
                            if ("tool" in message && currentTool) {
                                // Replace the "Processing..." message with actual output
                                const lastTerminalIndex = fullResponse.lastIndexOf(
                                    '<div class="bg-[#1e1e1e]'
                                );
                                if (lastTerminalIndex !== -1) {
                                    fullResponse =
                                        fullResponse.substring(0, lastTerminalIndex) +
                                        formatTerminalOutput(
                                            message.tool,
                                            currentTool.input,
                                            message.output,
                                        );
                                    setStreamedResponses(fullResponse);
                                    console.log("ENDING TOOL ⬆️⬆️⬆️⬆️⬆️⬆️⬆️⬆️⬆️⬆️");
                                    console.log("TOOLEND: Full response now:", fullResponse); // <--- AND HERE
                                }
                                setCurrentTool(null);
                            }
                            break;

                        case StreamMessageType.Error:
                            // Handle error message from the stream
                            if ("error" in message) {
                                throw new Error(message.error);
                            }
                            break;

                        case StreamMessageType.Done:
                            // Handle completion of the entire response
                            const assistantMessage: Doc<"messages"> = {
                                _id: `temp_assistant_${Date.now()}`,
                                chatId,
                                content: fullResponse,
                                role: "assistant",
                                createdAt: Date.now(),
                            } as Doc<"messages">;

                            // Save the complete message to the database
                            const convex = getConvexClient();
                            await convex.mutation(api.messages.store, {
                                chatId,
                                content: fullResponse,
                                role: "assistant",
                            });

                            setMessages((prev) => [...prev, assistantMessage]);
                            setStreamedResponses("");
                            console.log("WE ARE DONE WITH THE OUTPUT ⬆️⬆️⬆️⬆️⬆️⬆️⬆️⬆️⬆️⬆️");
                            return;

                    }
                }
            });

        } catch (error) {

            // Here we handle error during streaming
            console.error("Error sending message:", error);
            // Then we remove the optimistic user message if there was any error
            setMessages((prev) => prev.filter((msg) => msg._id !== optimisticUserMessage._id));
            setStreamedResponses(
                formatTerminalOutput(
                    "error",
                    "Failed to process message",
                    error instanceof Error ? error.message : "Unknwown Error"
                )
            );

        } finally {
            setIsLoading(false);
        }
    };

    return (
        <main className="flex flex-col h-[calc(100vh-theme(spacing.14))]">

            {/* Section for all the messages */}
            <section className="flex-1 overflow-y-auto bg-gray-50 p-2 md:p-0">
                <div className="max-w-4xl mx-auto p-4 space-y-3">

                    {messages?.length === 0 && <WelcomeMessage />}

                    {/* All the messages rendered over here */}
                    {messages?.map((message: Doc<"messages">) => (
                        <MessageBubble
                            key={message._id}
                            content={message.content}
                            isUser={message.role === "user"}
                        />
                    ))}

                    {/* Streamed Response */}
                    {streamedResponses && <MessageBubble content={streamedResponses} />}

                    {/* Loading Indicator */}
                    {isLoading && !streamedResponses && (
                        <div className="flex justify-start animate-in fade-in-0">
                            <div className="rounded-2xl px-4 py-3 bg-white text-gray-900 rounded-bl-none shadow-sm ring-1 ring-inset ring-gray-200">
                                <div className="flex items-center gap-1.5">
                                    {[0.3, 0.15, 0].map((delay, i) => (
                                        <div
                                            key={i}
                                            className="h-1.5 w-1.5 rounded-full bg-gray-400 animate-bounce"
                                            style={{ animationDelay: `-${delay}s` }}
                                        />
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Last Message rendered here */}
                    <div ref={messagesEndRef} />
                </div>
            </section>

            {/* Footer for query input */}
            <footer className="border-t bg-white p-4">
                <form onSubmit={handleSubmit} className="max-w-4xl mx-auto relative">
                    <div className="relative flex items-center">
                        <input type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Message AI Agent..."
                            className="flex-1 py-3 px-4 rounded-2xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-transparent pr-12 bg-gray-50 placeholder:text-gray-500"
                            disabled={isLoading}
                        />
                        <Button
                            type="submit"
                            disabled={isLoading || !input.trim}
                            className={`absolute right-1.5 rounded-xl h-9 w-9 p-0 flex items-center justify-center transition-all ${input.trim}`}
                        >
                            <ArrowUp />
                        </Button>
                    </div>
                </form>
            </footer>
        </main>
    )
}

export default ChatInterface