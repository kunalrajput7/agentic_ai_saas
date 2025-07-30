'use client';

import { Doc, Id } from "@/convex/_generated/dataModel";
import { useEffect, useRef, useState } from "react";
import { Button } from "./ui/button";
import { ArrowUp } from 'lucide-react';
import { ChatRequestBody } from "@/lib/types";
import { createSSEParser } from "@/lib/createSSEParser";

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
            createAt: Date.now(),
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
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify(requestBody),
            });

            if (!response.ok) throw new Error(await response.text());
            if (!response.body) throw new Error("No response body available");

            // Now after fetching the stream, we are handling it here.
            // Here we create an SSE parser and stream reader
            const parser = createSSEParser();
            const reader = response.body.getReader();

        } catch (error) {

            // Here we handle error during streaming
            console.error("Error sending message:", error);
            // Then we remove the optimistic user message if there was any error
            setMessages((prev) => prev.filter((msg) => msg._id !== optimisticUserMessage._id));
            setStreamedResponses(
                "Error"
                // formatTerminalOutput(
                //     "error",
                //     "Failed to process message",
                //     error instanceof Error ? error.message : "Unknwown Error"
                // )
            );
            
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <main className="flex flex-col h-[calc(100vh-theme(spacing.14))]">
            {/* Section for all the messages */}
            <section className="flex-1">
                <div>
                    {/* All the messages rendered over here */}
                    {messages.map((message) => (
                        <div key={message._id}>
                            {message.content}
                        </div>
                    ))}

                    {/* Last Message rendered here */}
                    <div ref={messagesEndRef}/>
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