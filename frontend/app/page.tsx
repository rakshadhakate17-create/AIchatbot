
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Client } from "@stomp/stompjs";
import {
  apiRequest,
  WS_BASE_URL,
  type Chat,
  type ChatbotResponse,
  type Message as ApiMessage,
} from "@/lib/api";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type Message = {
  id?: string;
  role: "user" | "assistant";
  content: string;
  feedback?: "LIKE" | "DISLIKE" | null;
};

type Conversation = {
  id: string;
  title: string;
  messages: Message[];
  updatedAt: number;
};

type ThemePreference = "DARK" | "LIGHT" | "SYSTEM";

const suggestions = [
  {
    icon: "⌘",
    title: "Learn something new",
    prompt: "Explain artificial intelligence in simple terms.",
  },
  {
    icon: "✎",
    title: "Write something",
    prompt: "Help me write a professional email.",
  },
  {
    icon: "✧",
    title: "Explore ideas",
    prompt: "Give me some innovative AI project ideas.",
  },
  {
    icon: "</>",
    title: "Code with AI",
    prompt: "Explain Spring Boot architecture.",
  },
];

export default function Home() {
  const router = useRouter();

  const [authChecked, setAuthChecked] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [conversationSearch, setConversationSearch] = useState("");

  const [chatbotName, setChatbotName] = useState("AI Assistant");
  const [theme, setTheme] = useState<ThemePreference>("DARK");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsNotice, setSettingsNotice] = useState("");

  const bottomRef = useRef<HTMLDivElement>(null);
  const stompClientRef = useRef<Client | null>(null);
  const pendingMessageRef = useRef<{ chatId: string; text: string } | null>(null);

  // Protect the dashboard using the JWT session.
  useEffect(() => {
    const token = sessionStorage.getItem("ai-chatbot-token");

    if (!token) {
      router.replace("/login");
      return;
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAuthChecked(true);
  }, [router]);

// Load user-specific settings from MongoDB.
  useEffect(() => {
    if (!authChecked) return;

    let cancelled = false;

    async function loadSettings() {
      const token = sessionStorage.getItem("ai-chatbot-token");

      if (!token) {
        router.replace("/login");
        return;
      }

      try {
        const saved = await apiRequest<{
          chatbotName: string;
          theme: ThemePreference;
        }>("/api/users/me/settings", {}, token);

        if (!cancelled) {
          setChatbotName(saved.chatbotName || "{chatbotName}");
          setTheme(saved.theme || "DARK");
        }
      } catch (error) {
        console.error("Unable to load user settings:", error);
      }
    }

    void loadSettings();

    return () => {
      cancelled = true;
    };
  }, [authChecked, router]);
  // Maintain an authenticated WebSocket connection for real-time chat.
  useEffect(() => {
    if (!authChecked) return;

    const token = sessionStorage.getItem("ai-chatbot-token");

    if (!token) {
      router.replace("/login");
      return;
    }

    const client = new Client({
      brokerURL: `${WS_BASE_URL}/ws`,

      connectHeaders: {
        Authorization: `Bearer ${token}`,
      },

      reconnectDelay: 5000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,

      onConnect: () => {
        console.log("WebSocket connected successfully.");

        client.subscribe("/user/queue/chat", (frame) => {
          try {
            const response = JSON.parse(frame.body) as ChatbotResponse;
            const assistant = response.assistantMessage;

            if (!assistant || !assistant.chatId) {
              throw new Error("Invalid AI response received.");
            }

            setConversations((previous) =>
              previous.map((conversation) =>
                conversation.id === assistant.chatId
                  ? {
                      ...conversation,
                      messages: [
                        ...conversation.messages,
                        {
                          id: assistant.id,
                          role: "assistant" as const,
                          content: assistant.content,
                          feedback: assistant.feedback ?? null,
                        },
                      ],
                      updatedAt: Date.now(),
                    }
                  : conversation
              )
            );

            if (
              pendingMessageRef.current?.chatId === assistant.chatId
            ) {
              pendingMessageRef.current = null;
            }

            setLoading(false);
          } catch (error) {
            console.error("Unable to process WebSocket response:", error);
            setLoading(false);
            pendingMessageRef.current = null;
            alert("Unable to read the AI response. Please refresh the conversation.");
          }
        });

        client.subscribe("/user/queue/errors", (frame) => {
          let errorMessage = "Unable to process your message.";

          try {
            const errorData = JSON.parse(frame.body) as {
              message?: string;
            };

            errorMessage = errorData.message || errorMessage;
          } catch {
            // Keep the default error message.
          }

          console.error("WebSocket message error:", errorMessage);

          pendingMessageRef.current = null;
          setLoading(false);
          alert(errorMessage);
        });
      },

      onStompError: (frame) => {
        console.error("STOMP error:", frame.headers.message || frame.body);

        if (pendingMessageRef.current) {
          pendingMessageRef.current = null;
          setLoading(false);
          alert("WebSocket server error. Check your conversation before sending again.");
        }
      },

      onWebSocketClose: () => {
        console.warn("WebSocket connection closed.");

        if (pendingMessageRef.current) {
          pendingMessageRef.current = null;
          setLoading(false);
          alert("WebSocket disconnected while processing. Check your conversation history.");
        }
      },

      onWebSocketError: (event) => {
        console.error("WebSocket transport error:", event);
      },
    });

    stompClientRef.current = client;
    client.activate();

    return () => {
      if (stompClientRef.current === client) {
        stompClientRef.current = null;
      }

      void client.deactivate();
    };
  }, [authChecked, router]);
  const activeConversation = conversations.find(
    (chat) => chat.id === activeChatId
  );

  const messages = activeConversation?.messages ?? [];
  const filteredConversations = conversations.filter((chat) =>
    chat.title.toLowerCase().includes(conversationSearch.trim().toLowerCase())
  );

  // Load conversations from MongoDB through Spring Boot.
  useEffect(() => {
    if (!authChecked) return;

    let cancelled = false;

    async function loadChats() {
      const token = sessionStorage.getItem("ai-chatbot-token");

      if (!token) {
        router.replace("/login");
        return;
      }

      try {
        const chats = await apiRequest<Chat[]>(
          "/api/chats",
          {},
          token
        );

        const loadedConversations: Conversation[] = chats
          .map((chat) => ({
            id: chat.id,
            title: chat.title,
            messages: [],
            updatedAt: Date.parse(chat.updatedAt) || Date.now(),
          }))
          .sort((a, b) => b.updatedAt - a.updatedAt);

        // Keep the saved history in the sidebar, but always start on a fresh
        // blank chat after login (or page refresh). Older chats open on click.
        if (!cancelled) {
          setConversations(loadedConversations);
          setActiveChatId(null);
          setInput("");
        }
      } catch (error) {
        console.error("Unable to load chats:", error);
      }
    }

    void loadChats();

    return () => {
      cancelled = true;
    };
  }, [authChecked, router]);

  // Scroll to the latest message.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Start a new conversation.
  function startNewChat() {
    setActiveChatId(null);
    setInput("");
    setLoading(false);
    setSidebarOpen(false);
  }

  // Open an existing conversation and load its messages from MongoDB.
  async function openConversation(id: string) {
    const token = sessionStorage.getItem("ai-chatbot-token");

    if (!token) {
      router.replace("/login");
      return;
    }

    setActiveChatId(id);
    setInput("");
    setLoading(true);
    setSidebarOpen(false);

    try {
      const apiMessages = await apiRequest<ApiMessage[]>(
        `/api/messages/chat/${id}`,
        {},
        token
      );

      const loadedMessages: Message[] = apiMessages.map((message) => ({
        id: message.id,
        role: message.role === "USER" ? "user" : "assistant",
        content: message.content,
        feedback: message.feedback ?? null,
      }));

      setConversations((previous) =>
        previous.map((chat) =>
          chat.id === id
            ? { ...chat, messages: loadedMessages }
            : chat
        )
      );
    } catch (error) {
      console.error("Unable to load conversation messages:", error);

      alert(
        error instanceof Error
          ? error.message
          : "Unable to load conversation."
      );
    } finally {
      setLoading(false);
    }
  }

  // Delete a conversation permanently from MongoDB.
  async function deleteConversation(id: string) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this conversation?"
    );

    if (!confirmed) return;

    const token = sessionStorage.getItem("ai-chatbot-token");

    if (!token) {
      router.replace("/login");
      return;
    }

    try {
      await apiRequest<void>(
        `/api/chats/${id}`,
        {
          method: "DELETE",
        },
        token
      );

      const remainingConversations = conversations.filter(
        (chat) => chat.id !== id
      );

      setConversations(remainingConversations);

      if (activeChatId === id) {
        setActiveChatId(null);

        const latestChat = [...remainingConversations].sort(
          (a, b) => b.updatedAt - a.updatedAt
        )[0];

        if (latestChat) {
          void openConversation(latestChat.id);
        }
      }
    } catch (error) {
      console.error("Unable to delete conversation:", error);

      alert(
        error instanceof Error
          ? error.message
          : "Unable to delete conversation."
      );
    }
  }

  // Rename a conversation in MongoDB and update the sidebar.
  async function renameConversation(id: string, currentTitle: string) {
    const nextTitle = window.prompt("Rename conversation", currentTitle)?.trim();
    if (!nextTitle || nextTitle === currentTitle) return;

    const token = sessionStorage.getItem("ai-chatbot-token");
    if (!token) {
      router.replace("/login");
      return;
    }

    try {
      const updatedChat = await apiRequest<Chat>(
        `/api/chats/${id}`,
        {
          method: "PUT",
          body: JSON.stringify({ title: nextTitle }),
        },
        token
      );

      setConversations((previous) =>
        previous.map((chat) =>
          chat.id === id
            ? { ...chat, title: updatedChat?.title ?? nextTitle }
            : chat
        )
      );
    } catch (error) {
      alert(error instanceof Error ? error.message : "Unable to rename conversation.");
    }
  }

  // Save Like or Dislike feedback for an AI response.
  async function submitFeedback(
    messageId: string,
    feedback: "LIKE" | "DISLIKE"
  ) {
    const token = sessionStorage.getItem("ai-chatbot-token");

    if (!token) {
      router.replace("/login");
      return;
    }

    try {
      const updatedMessage = await apiRequest<ApiMessage>(
        `/api/messages/${messageId}/feedback`,
        {
          method: "PUT",
          body: JSON.stringify({ feedback }),
        },
        token
      );

      // Update the selected message without changing other messages.
      setConversations((previous) =>
        previous.map((conversation) => ({
          ...conversation,
          messages: conversation.messages.map((message) =>
            message.id === messageId
              ? {
                  ...message,
                  feedback: updatedMessage.feedback ?? feedback,
                }
              : message
          ),
        }))
      );
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "Unable to save feedback."
      );
    }
  }

  // Retry generation for the selected conversation, then refresh its messages.
  async function retryAssistant(id: string) {
    if (loading) return;

    const token = sessionStorage.getItem("ai-chatbot-token");
    if (!token) {
      router.replace("/login");
      return;
    }

    setLoading(true);
    try {
      await apiRequest<unknown>(
        `/api/messages/chat/${id}/retry`,
        { method: "POST" },
        token
      );

      const apiMessages = await apiRequest<ApiMessage[]>(
        `/api/messages/chat/${id}`,
        {},
        token
      );
      const loadedMessages: Message[] = apiMessages.map((message) => ({
        id: message.id,
        role: message.role === "USER" ? "user" : "assistant",
        content: message.content,
        feedback: message.feedback ?? null,
      }));

      setConversations((previous) =>
        previous.map((chat) =>
          chat.id === id
            ? { ...chat, messages: loadedMessages, updatedAt: Date.now() }
            : chat
        )
      );
    } catch (error) {
      alert(error instanceof Error ? error.message : "Unable to retry the AI response.");
    } finally {
      setLoading(false);
    }
  }

  // Delete all conversations owned by the signed-in user.
  async function clearAllConversations() {
    if (conversations.length === 0) return;
    const confirmed = window.confirm(
      `Delete all ${conversations.length} conversations? This cannot be undone.`
    );
    if (!confirmed) return;

    const token = sessionStorage.getItem("ai-chatbot-token");
    if (!token) {
      router.replace("/login");
      return;
    }

    setLoading(true);
    const deletedIds: string[] = [];
    try {
      for (const chat of conversations) {
        await apiRequest<void>(
          `/api/chats/${chat.id}`,
          { method: "DELETE" },
          token
        );
        deletedIds.push(chat.id);
      }

      setConversations([]);
      setActiveChatId(null);
      setInput("");
      setConversationSearch("");
    } catch (error) {
      setConversations((previous) => previous.filter((chat) => !deletedIds.includes(chat.id)));
      if (activeChatId && deletedIds.includes(activeChatId)) setActiveChatId(null);
      alert(error instanceof Error
        ? `${error.message}\nDeleted ${deletedIds.length} of the conversations.`
        : `Could not delete every conversation. Deleted ${deletedIds.length}.`);
    } finally {
      setLoading(false);
    }
  }

  // End the local JWT session and return to the login screen.
  function logout() {
    sessionStorage.removeItem("ai-chatbot-token");
    sessionStorage.removeItem("ai-chatbot-user");
    sessionStorage.removeItem("ai-chatbot-open-new-chat");
    router.replace("/login");
  }

  // Save chatbot name and theme preferences to MongoDB.
  async function saveSettings() {
    const token = sessionStorage.getItem("ai-chatbot-token");

    if (!token) {
      router.replace("/login");
      return;
    }

    const name = chatbotName.trim();

    if (!name) {
      setSettingsNotice("Please enter a chatbot name.");
      return;
    }

    setSettingsSaving(true);
    setSettingsNotice("");

    try {
      const saved = await apiRequest<{
        chatbotName: string;
        theme: ThemePreference;
      }>(
        "/api/users/me/settings",
        {
          method: "PUT",
          body: JSON.stringify({
            chatbotName: name,
            theme,
          }),
        },
        token
      );

      setChatbotName(saved.chatbotName);
      setTheme(saved.theme);
      setSettingsNotice("Settings saved successfully.");
    } catch (error) {
      setSettingsNotice(
        error instanceof Error
          ? error.message
          : "Unable to save settings."
      );
    } finally {
      setSettingsSaving(false);
    }
  }
  // Send messages through the authenticated STOMP connection.
  async function sendMessage() {
    const text = input.trim();

    if (!text || loading) return;

    const token = sessionStorage.getItem("ai-chatbot-token");

    if (!token) {
      router.replace("/login");
      return;
    }

    const client = stompClientRef.current;

    if (!client || !client.connected) {
      alert("Real-time connection is not ready. Please wait and try again.");
      return;
    }

    setInput("");
    setLoading(true);

    try {
      let backendChatId = activeChatId;

      const isBackendChatId =
        !!backendChatId && /^[a-f\d]{24}$/i.test(backendChatId);

      // Create a MongoDB chat for a new conversation.
      if (!isBackendChatId) {
        const chat = await apiRequest<Chat>(
          "/api/chats",
          {
            method: "POST",
            body: JSON.stringify({
              title:
                text.length > 35
                  ? text.slice(0, 35) + "..."
                  : text,
            }),
          },
          token
        );

        backendChatId = chat.id;
      }

      if (!backendChatId) {
        throw new Error("Unable to create or identify the conversation.");
      }

      if (!client.connected) {
        throw new Error("WebSocket disconnected. Please try again.");
      }

      const chatId = backendChatId;

      pendingMessageRef.current = {
        chatId,
        text,
      };

      // Display the user message immediately.
      const userMessage: Message = {
        role: "user",
        content: text,
      };

      setConversations((previous) => {
        const existing = previous.find(
          (conversation) => conversation.id === chatId
        );

        const title =
          existing?.title ??
          (text.length > 35 ? text.slice(0, 35) + "..." : text);

        const updatedConversation: Conversation = {
          id: chatId,
          title,
          messages: [
            ...(existing?.messages ?? []),
            userMessage,
          ],
          updatedAt: Date.now(),
        };

        return [
          updatedConversation,
          ...previous.filter((conversation) => conversation.id !== chatId),
        ].sort((a, b) => b.updatedAt - a.updatedAt);
      });

      setActiveChatId(chatId);

      // Send to Spring Boot through STOMP.
      client.publish({
        destination: "/app/chat.send",
        body: JSON.stringify({
          chatId,
          content: text,
        }),
      });

    } catch (error) {
      console.error("WebSocket message sending failed:", error);

      const pending = pendingMessageRef.current;

      if (pending) {
        setConversations((previous) =>
          previous.map((conversation) => {
            if (conversation.id !== pending.chatId) {
              return conversation;
            }

            const messages = [...conversation.messages];
            const lastMessage = messages[messages.length - 1];

            if (
              lastMessage?.role === "user" &&
              lastMessage.content === pending.text
            ) {
              messages.pop();
            }

            return {
              ...conversation,
              messages,
            };
          })
        );
      }

      pendingMessageRef.current = null;
      setInput(text);
      setLoading(false);

      alert(
        error instanceof Error
          ? error.message
          : "Unable to send message. Please try again."
      );
    }
  }


  if (!authChecked) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#090d18] text-white">
        <p className="text-sm text-slate-400">
          Checking your session...
        </p>
      </main>
    );
  }

  return (
    <main data-chat-theme={theme.toLowerCase()} className="flex h-screen overflow-hidden bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#172554] via-[#090d18] to-[#060810] text-white">

      {/* Mobile overlay */}
      {sidebarOpen && (
        <button
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/65 backdrop-blur-sm md:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[275px] flex-col border-r border-white/[0.07] bg-[#0b1220]/95 p-5 shadow-[20px_0_60px_rgba(0,0,0,0.18)] backdrop-blur-xl transition-transform duration-300 md:relative md:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >

        {/* Brand */}
        <div className="mb-9 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 text-xl shadow-lg shadow-blue-500/20">
              ✦
            </div>

            <div>
              <h1 className="text-[17px] font-bold tracking-tight">
                {chatbotName}
              </h1>

              <p className="text-[11px] text-slate-500">
                Your intelligent assistant
              </p>
            </div>
          </div>

          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-2 text-slate-400 hover:bg-white/5 md:hidden"
            aria-label="Close menu"
          >
            ×
          </button>
        </div>

        {/* New Chat */}
        <button
          onClick={startNewChat}
          className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-3 text-sm font-semibold shadow-lg shadow-blue-600/15 transition hover:brightness-110 active:scale-[0.98]"
        >
          <span className="text-lg">＋</span>
          New Chat
        </button>

        {/* Workspace */}
        <div className="mt-9">
          <p className="mb-3 px-2 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
            Workspace
          </p>

          <button
            onClick={startNewChat}
            className="flex w-full items-center gap-3 rounded-lg bg-white/[0.06] px-3 py-2.5 text-left text-sm text-slate-200 transition hover:bg-white/10"
          >
            <span className="text-blue-400">▣</span>
            All conversations
          </button>
        </div>

        {/* Recent Conversations */}
        <div className="mt-9 flex-1 overflow-y-auto">
          <div className="mb-3 flex items-center justify-between px-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
              Recent conversations
            </p>

            <span className="text-xs text-slate-600">
              {conversations.length}
            </span>
          </div>

          <input
            type="search"
            value={conversationSearch}
            onChange={(event) => setConversationSearch(event.target.value)}
            placeholder="Search conversations..."
            aria-label="Search conversations"
            className="mb-3 w-full rounded-lg border border-white/10 bg-[#090f1b] px-3 py-2 text-xs text-slate-200 outline-none placeholder:text-slate-600 focus:border-blue-500/40"
          />

          {conversations.length > 0 && (
            <button
              onClick={clearAllConversations}
              className="mb-3 flex w-full items-center gap-2 rounded-xl border border-rose-400/20 bg-rose-500/[0.06] px-3 py-2.5 text-left text-xs font-medium text-rose-300 transition hover:border-rose-400/40 hover:bg-rose-500/[0.13]"
            >
              <span aria-hidden="true">⌫</span> Clear all conversation history
            </button>
          )}

          {conversations.length > 0 ? (
            filteredConversations.length > 0 ? (
            <div className="space-y-1">
              {filteredConversations.map((chat) => (
                <div
                  key={chat.id}
                  className={`group flex items-center gap-1 rounded-lg border transition ${
                    activeChatId === chat.id
                      ? "border-blue-500/20 bg-blue-500/[0.09]"
                      : "border-transparent hover:bg-white/[0.05]"
                  }`}
                >
                  <button
                    onClick={() => openConversation(chat.id)}
                    title={chat.title}
                    className="min-w-0 flex-1 truncate px-3 py-3 text-left text-xs text-slate-300"
                  >
                    <span className="mr-2 text-blue-400">
                      ▤
                    </span>
                    {chat.title}
                  </button>

                  <button
                    onClick={() => renameConversation(chat.id, chat.title)}
                    title="Rename conversation"
                    aria-label={`Rename ${chat.title}`}
                    className="rounded-md px-2 py-1 text-slate-600 transition hover:bg-blue-500/10 hover:text-blue-300 md:opacity-0 md:group-hover:opacity-100"
                  >
                    ✎
                  </button>

                  <button
                    onClick={() => deleteConversation(chat.id)}
                    title="Delete conversation"
                    aria-label={`Delete ${chat.title}`}
                    className="mr-1 rounded-md px-2 py-1 text-slate-600 transition hover:bg-red-500/10 hover:text-red-400 md:opacity-0 md:group-hover:opacity-100"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            ) : (
              <p className="rounded-lg px-3 py-4 text-xs text-slate-500">
                No conversations match “{conversationSearch}”.
              </p>
            )
          ) : (
            <div className="rounded-xl border border-dashed border-white/10 px-3 py-6 text-center">
              <div className="mb-2 text-xl text-slate-600">
                ▤
              </div>

              <p className="text-xs text-slate-500">
                Your conversations will appear here.
              </p>

              <p className="mt-2 text-[10px] text-slate-600">
                Start a new chat to get going.
              </p>
            </div>
          )}
        </div>

        {/* User Profile */}
        <div className="border-t border-white/[0.07] pt-5">
          <div className="flex items-center gap-3 rounded-xl p-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-violet-600 text-sm font-bold">
              AI
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">
                {chatbotName}
              </p>

              <p className="text-[11px] text-slate-500">
                Personal workspace
              </p>
            </div>

            <button
              onClick={logout}
              className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-rose-400/30 hover:bg-rose-500/10 hover:text-rose-300"
              aria-label="Log out"
              title="Log out"
            >
              Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Main Area */}
      <section className="flex min-w-0 flex-1 flex-col">

        {/* Header */}
        <header className="flex h-[68px] shrink-0 items-center justify-between border-b border-white/[0.07] bg-[#0b101d]/90 px-4 sm:px-7">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-white/10 px-3 py-2 text-slate-300 hover:bg-white/5 md:hidden"
              aria-label="Open sidebar"
            >
              ☰
            </button>

            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                {chatbotName}
              </h2>

              <p className="text-[11px] text-slate-500">
                Your space for ideas and creativity
              </p>
            </div>
          </div>

          <button type="button" onClick={() => { setSettingsNotice(""); setSettingsOpen(true); }} aria-label="Open chatbot settings" className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/10">
            <span aria-hidden="true">⚙</span>

            <span className="text-[11px] font-medium text-emerald-400">
              Settings
            </span>
          </button>
        </header>

        {/* Conversation Area */}
        <div className="flex flex-1 flex-col overflow-y-auto px-4 py-8 sm:px-8">

          {messages.length === 0 ? (
            <div className="m-auto w-full max-w-[760px] py-8">

              {/* Welcome */}
              <div className="mb-10 text-center">
                <div className="relative mx-auto mb-7 flex h-[76px] w-[76px] items-center justify-center rounded-[25px] border border-blue-400/20 bg-gradient-to-br from-blue-500/20 to-violet-600/20 text-4xl text-blue-300 shadow-[0_0_65px_rgba(59,130,246,0.12)]">
                  ✦

                  <span className="absolute -right-1 -top-1 h-4 w-4 rounded-full border-[3px] border-[#090d18] bg-emerald-400" />
                </div>

                <p className="mb-4 text-[11px] font-bold uppercase tracking-[0.24em] text-blue-400">
                  Welcome to your AI workspace
                </p>

                <h2 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
                  What can I help

                  <span className="block bg-gradient-to-r from-blue-400 via-indigo-400 to-violet-400 bg-clip-text text-transparent">
                    you with today?
                  </span>
                </h2>

                <p className="mx-auto mt-5 max-w-[430px] text-sm leading-7 text-slate-400">
                  Ask questions, discover ideas, write content or build
                  something amazing. Your AI assistant is ready.
                </p>
              </div>

              {/* Suggestions */}
              <div className="mb-3 flex items-center justify-between px-1">
                <p className="text-xs font-semibold text-slate-400">
                  Explore what you can do
                </p>

                <span className="text-[10px] text-slate-600">
                  QUICK PROMPTS
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {suggestions.map((item) => (
                  <button
                    key={item.title}
                    onClick={() => setInput(item.prompt)}
                    className="group rounded-2xl border border-white/[0.08] bg-[#111a2a] p-5 text-left transition duration-200 hover:-translate-y-0.5 hover:border-blue-400/30 hover:bg-[#152137]"
                  >
                    <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/10 text-sm font-bold text-blue-400 transition group-hover:bg-blue-500/20">
                      {item.icon}
                    </div>

                    <p className="mb-1 text-sm font-semibold text-slate-200">
                      {item.title}
                    </p>

                    <p className="text-xs leading-5 text-slate-500">
                      {item.prompt}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto flex w-full max-w-[790px] flex-col gap-8 py-5">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`flex gap-3 ${
                    message.role === "user"
                      ? "justify-end"
                      : "justify-start"
                  }`}
                >
                  {message.role === "assistant" && (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 text-lg">
                      ✦
                    </div>
                  )}

                  <div className="max-w-[85%]">
                    <div
                      className={`rounded-2xl px-5 py-4 text-sm leading-7 ${
                        message.role === "user"
                          ? "whitespace-pre-wrap rounded-br-sm bg-gradient-to-br from-blue-600 to-indigo-600 text-white"
                          : "rounded-bl-sm border border-white/[0.08] bg-[#131d2e] text-slate-200"
                      }`}
                    >
                      {message.role === "assistant" ? (
                        <div className="prose prose-invert prose-sm max-w-none break-words prose-pre:overflow-x-auto prose-pre:rounded-xl prose-pre:border prose-pre:border-white/10 prose-pre:bg-[#090f1b] prose-code:text-blue-200 prose-a:text-blue-300">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {message.content}
                          </ReactMarkdown>
                        </div>
                      ) : (
                        message.content
                      )}
                    </div>

                    {message.role === "assistant" && message.id && (
                      <div className="mt-2 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => submitFeedback(message.id!, "LIKE")}
                          aria-label="Like AI response"
                          aria-pressed={message.feedback === "LIKE"}
                          className={`rounded-lg px-3 py-1.5 text-xs transition ${
                            message.feedback === "LIKE"
                              ? "bg-blue-500/15 text-blue-300"
                              : "text-slate-500 hover:bg-white/5 hover:text-blue-300"
                          }`}
                        >
                          👍 Like
                        </button>

                        <button
                          type="button"
                          onClick={() => submitFeedback(message.id!, "DISLIKE")}
                          aria-label="Dislike AI response"
                          aria-pressed={message.feedback === "DISLIKE"}
                          className={`rounded-lg px-3 py-1.5 text-xs transition ${
                            message.feedback === "DISLIKE"
                              ? "bg-red-500/15 text-red-300"
                              : "text-slate-500 hover:bg-white/5 hover:text-red-300"
                          }`}
                        >
                          👎 Dislike
                        </button>
                      </div>
                    )}

                    {message.role === "assistant" &&
                      index === messages.length - 1 && activeChatId && (
                        <button
                          onClick={() => retryAssistant(activeChatId)}
                          disabled={loading}
                          className="mt-2 rounded-lg px-2 py-1 text-xs text-slate-500 transition hover:bg-white/5 hover:text-blue-300 disabled:opacity-40"
                        >
                          ↻ Retry response
                        </button>
                      )}
                  </div>

                  {message.role === "user" && (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-700 text-[10px] font-bold">
                      YOU
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600">
                    ✦
                  </div>

                  <div className="flex items-center gap-1 rounded-2xl border border-white/10 bg-[#131d2e] px-5 py-4">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-400" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-400 [animation-delay:150ms]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-400 [animation-delay:300ms]" />

                    <span className="ml-2 text-xs text-slate-400">
                      AI is thinking
                    </span>
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {/* Message Composer */}
        <div className="shrink-0 border-t border-white/[0.07] bg-[#0b101d] px-4 pb-5 pt-4 sm:px-8">
          <div className="mx-auto max-w-[790px]">
            <div className="flex items-end gap-3 rounded-2xl border border-white/10 bg-[#141e2e] p-2 transition focus-within:border-blue-500/50 focus-within:shadow-[0_0_25px_rgba(59,130,246,0.07)]">
              <textarea
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder="Ask anything..."
                className="max-h-32 min-h-[46px] min-w-0 flex-1 resize-none bg-transparent px-3 py-3 text-sm leading-6 text-white outline-none placeholder:text-slate-500"
              />

              <button
                onClick={sendMessage}
                disabled={!input.trim() || loading}
                aria-label="Send message"
                className="mb-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-xl font-bold text-white shadow-lg shadow-blue-600/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-35"
              >
                ↑
              </button>
            </div>

            <p className="mt-3 text-center text-[10px] text-slate-600">
              AI can make mistakes. Verify important information.
            </p>
          </div>
        </div>
      </section>
          {settingsOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setSettingsOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-title"
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0b1220] p-6 shadow-2xl"
          >
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 id="settings-title" className="text-lg font-semibold text-white">
                  Chatbot Settings
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Personalize your assistant.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close settings"
                className="rounded-lg px-3 py-2 text-slate-400 hover:bg-white/10"
              >
                ×
              </button>
            </div>

            <div className="space-y-5">
              <div>
                <label
                  htmlFor="chatbot-name"
                  className="mb-2 block text-sm font-medium text-slate-200"
                >
                  Chatbot name
                </label>

                <input
                  id="chatbot-name"
                  type="text"
                  maxLength={40}
                  value={chatbotName}
                  onChange={(event) => {
                    setChatbotName(event.target.value);
                    setSettingsNotice("");
                  }}
                  placeholder="Enter chatbot name"
                  className="w-full rounded-xl border border-white/10 bg-[#090f1b] px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
                />

                <p className="mt-1 text-right text-[11px] text-slate-500">
                  {chatbotName.length}/40
                </p>
              </div>

              <div>
                <label
                  htmlFor="chatbot-theme"
                  className="mb-2 block text-sm font-medium text-slate-200"
                >
                  Appearance
                </label>

                <select
                  id="chatbot-theme"
                  value={theme}
                  onChange={(event) => {
                    setTheme(event.target.value as ThemePreference);
                    setSettingsNotice("");
                  }}
                  className="w-full rounded-xl border border-white/10 bg-[#090f1b] px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
                >
                  <option value="DARK">Dark</option>
                  <option value="LIGHT">Light</option>
                  <option value="SYSTEM">System default</option>
                </select>

                <p className="mt-2 text-xs text-slate-500">
                  System default follows your device appearance preference.
                </p>
              </div>

              {settingsNotice && (
                <p role="status" className="text-sm text-blue-400">
                  {settingsNotice}
                </p>
              )}
            </div>

            <div className="mt-7 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-slate-300 hover:bg-white/5"
              >
                Close
              </button>

              <button
                type="button"
                onClick={saveSettings}
                disabled={settingsSaving}
                className="rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50"
              >
                {settingsSaving ? "Saving..." : "Save settings"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
