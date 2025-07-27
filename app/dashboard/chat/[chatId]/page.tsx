import ChatInterface from "@/components/ChatInterface";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { getConvexClient } from "@/lib/convex";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

interface ChatPageProps {
    params: Promise<{
        chatId: Id<"chats">;
    }>;
}

async function ChatPage({ params }: ChatPageProps) {
    const { chatId } = await params;

    // Check if user is logged in - get user authentication
    const { userId } = await auth();
    if (!userId) {
        redirect("/");
    }

    try {
        // Get the Convex client and fetch chat and messages. (will be using a helper function)
        const convex = getConvexClient();

        // Get all the messages
        const initialMessages = await convex.query(api.messages.list, { chatId });

        return (
            <div className="flex-1 overflow-hidden">
                {/* We will use a Chat Interface helper function common for all the chat bubbles */}
                <ChatInterface chatId={chatId} initialMessages={initialMessages} />
            </div>
        )
    } catch (error) {
        console.error("Error loading the chat:", error);
        redirect("/dashboard");
    }


}

export default ChatPage