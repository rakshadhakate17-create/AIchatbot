const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

export const WS_BASE_URL = API_BASE_URL
  .replace(/^https:/, "wss:")
  .replace(/^http:/, "ws:");

export type AuthResponse = {
  token: string;
  message: string;
  name: string;
  email: string;
  role: string;
};

export type Chat = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
};

export type Message = {
  id: string;
  chatId: string;
  role: "USER" | "ASSISTANT";
  content: string;
  feedback?: "LIKE" | "DISLIKE" | null;
  createdAt: string;
};

export type ChatbotResponse = {
  userMessage: Message;
  assistantMessage: Message;
};

type ApiOptions = Omit<RequestInit, "headers"> & {
  headers?: Record<string, string>;
};

export async function apiRequest<T>(
  endpoint: string,
  options: ApiOptions = {},
  token?: string
): Promise<T> {
  const headers: Record<string, string> = {
    ...options.headers,
  };

  if (options.body) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const responseText = await response.text();

    let errorMessage = responseText || `Request failed: ${response.status}`;

    try {
      const errorData = JSON.parse(responseText);
      errorMessage =
        errorData.error ||
        errorData.message ||
        errorMessage;
    } catch {
      // Keep the original response text.
    }

    throw new Error(errorMessage);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}
