// Pendo agent analytics. The Pendo snippet adds window.pendo when it loads, so it
// can be missing (for example, when the snippet isn't installed or is blocked).
type PendoAgentEventType = "prompt" | "agent_response" | "user_reaction";

interface PendoAgentEventMetadata {
  agentId: string;
  conversationId: string;
  messageId: string;
  content: string;
  modelUsed?: string;
  suggestedPrompt?: boolean;
  toolsUsed?: string[];
  fileUploaded?: boolean;
}

interface Window {
  pendo?: {
    trackAgent?: (eventType: PendoAgentEventType, metadata: PendoAgentEventMetadata) => void;
  };
}
