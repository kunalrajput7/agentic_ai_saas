# 🧠 Agentic AI SaaS – Technical Flow & Architecture

## Project Overview

Agentic AI SaaS is a full-stack, production-grade chat assistant platform that goes beyond simple conversation. Powered by state-of-the-art LLMs (Anthropic Claude, OpenAI GPT), it can **think, plan, and execute** using a wide variety of tools and APIs—just like a true AI agent. Users interact through a real-time streaming chat UI, while behind the scenes, the system dynamically orchestrates LLM reasoning, prompt engineering, memory, tool-calling, and data persistence.

### What Makes It Unique?

- **Agentic Orchestration:**  
  Not just “chat”—the LLM can search, call APIs, read data, summarize, and combine steps to solve complex user tasks.

- **Graph-Based Reasoning:**  
  Built using [LangGraph](https://github.com/langchain-ai/langgraph), your app leverages a graph state machine to manage agent flows and decisions, ensuring flexible, robust, and explainable reasoning.

- **Tool-Calling and Workflow Integration:**  
  Tools are deployed via IBM’s [WxFlows](https://github.com/ibm/wxflows), which natively integrates with LangChain, enabling the agent to call APIs, process data, or trigger workflows—**dynamically chosen at runtime by the LLM**.

- **Prompt Engineering & Caching:**  
  Advanced system prompts instruct the AI on tool use and reasoning, while prompt caching slashes token usage, cuts costs, and makes the assistant lightning fast.

- **Live Streaming UX:**  
  Frontend uses **Server Sent Events (SSE)** to display streamed responses as they are generated—including live tool invocation and real-time “terminal” output.

- **Modern Tech Stack:**  
  - Next.js (frontend)
  - TypeScript (all code)
  - Tailwind CSS & shadcn-UI (design)
  - Convex (cloud-native, serverless DB)
  - Clerk (authentication)
  - LangChain, LangGraph, WxFlows (agentic orchestration)
  - Scalable, modular, and easy to extend

### Example Use Cases

- Ask questions and get direct answers, *or* let the agent search Google, fetch YouTube transcripts, analyze data, or connect with external APIs.
- The system can chain together tools, do lookups, aggregate results, and present summaries—all in a natural chat flow.
- “How do I cook Tiramisu?” → The agent fetches a recipe from the tool database and explains it step-by-step, streaming each stage to the user.

### Who Is This For?

- AI builders who want production-ready agentic architecture
- SaaS founders building next-gen “AI with tools”
- Teams who need explainability, modularity, and real-time feedback
- Anyone who wants to see what modern LLMs can do with true **dynamic tool use**!

---

## 📚 Full Documentation

See the detailed docs for architecture, setup, and extensibility:

[**→ View the Documentation**](https://github.com/kunalrajput7/agentic_ai_saas/blob/master/docs/Agentic_AI_Saas_Documentation.pdf) <!-- Replace this link with your actual docs URL -->


## System Architecture & Flow Overview

### 1. User Experience (Frontend)

- The user interacts with a chat interface built using **Next.js** and **React**.
- Messages are displayed in real time using a modern UI powered by Tailwind and shadcn-UI.
- The UI supports **streamed responses** from the backend using **Server Sent Events (SSE)** for a “true streaming” chat experience.

---

### 2. Message Submission & Real-Time Streaming (SSE)

- When a user submits a message:
    - The frontend displays the message instantly.
    - An **SSE connection** is opened to `/api/chat/stream`.
- **SSE** allows the backend to stream the AI’s response chunk-by-chunk, so users see the assistant “typing” in real time, not waiting for the whole reply.

---

### 3. Backend Orchestration Flow

#### a. Message Intake

- The backend receives:
    - The user’s new message
    - Full chat history
    - User/session info
- Converts messages into **LangChain** message objects for the LLM.

#### b. Prompt Engineering

- Every conversation starts with a **system prompt** (`systemMessage.ts`).
    - Instructs the agent about its behavior, available tools, and style.
    - Contains detailed tool descriptions and rules.
- **Prompt engineering** ensures the AI “understands” its role and the available actions.

#### c. Prompt Caching

- **Prompt caching** is enabled to optimize cost and speed:
    - System prompt, latest message, and second-to-last human message are flagged for caching.
    - Reduces repetitive token usage on common instructions.
    - Speeds up LLM responses and lowers costs.

---

#### d. Orchestration: LangChain + LangGraph + WxFlows

##### i. LangChain

- Provides building blocks:
    - Message handling
    - Tools and agents
    - LLM integration
    - Memory and conversation state

##### ii. LangGraph

- Orchestrates conversation flow using a **graph-based state machine**:
    - **Agent node:** Main LLM reasoning step (decides what to do next)
    - **Tool nodes:** Interface for calling external APIs/tools via WxFlows
    - **Edges** determine how the agent moves between nodes based on the conversation state

##### iii. WxFlows

- **LLM-native orchestration platform** (by IBM)
- Hosts tools and exposes them as APIs for the agent
- Deeply integrates with LangChain and LangGraph
- Allows tools to be dynamically selected and invoked by the LLM at runtime

---

#### e. Agentic Reasoning Loop

1. **LangGraph** invokes the agent node with all relevant context and prompt caching.
2. The LLM (agent) decides:
    - Reply directly, or
    - Call one or more tools (using WxFlows)
3. If a tool call is needed:
    - The relevant tool node is triggered via LangGraph.
    - Tool executes (API call, database lookup, etc.) and returns a result.
    - Result is passed back to the agent for final reasoning and reply.
4. Assistant’s reply is **streamed** back to the user over SSE (including intermediate tool execution if relevant).

---

### 4. Real-Time Streaming and Tool Output

- Text is streamed token-by-token in chat bubbles.
- **Tool usage** is shown in a “terminal-like” UI, displaying live tool invocation and result for transparency and debugging.

---

### 5. Data Persistence

- All messages (user, assistant, tool) are saved to **Convex** database for session continuity and analytics.

---

## Sequence Diagram (Text Version)

```mermaid
sequenceDiagram
  User->>Frontend: Types message
  Frontend->>Backend (/api/chat/stream): Sends message via SSE
  Backend->>LangGraph: Processes message (with system prompt & cache)
  LangGraph->>Agent Node: LLM decides next step
  Agent Node->>Tool Node (WxFlows): (If needed) Calls external tool(s)
  Tool Node->>Agent Node: Returns tool result
  Agent Node->>Backend: Returns final response
  Backend->>Frontend: Streams response (tokens, tool output)
  Frontend->>User: Renders chat & terminal blocks in real time