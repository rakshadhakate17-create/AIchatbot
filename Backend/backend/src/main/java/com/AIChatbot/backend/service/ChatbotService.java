
package com.AIChatbot.backend.service;

import com.AIChatbot.backend.dto.ChatbotResponse;
import com.AIChatbot.backend.dto.MessageResponse;
import com.AIChatbot.backend.entity.Message;

import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ChatbotService {

    private final GeminiService geminiService;
    private final MessageService messageService;

    public ChatbotService(
            GeminiService geminiService,
            MessageService messageService) {

        this.geminiService = geminiService;
        this.messageService = messageService;
    }

    public ChatbotResponse processMessage(
            String chatId,
            String ownerEmail,
            String content) {

        // 1. Save the user's message.
        Message userMessage = messageService.saveMessage(
                chatId,
                ownerEmail,
                "USER",
                content
        );

        // 2. Retrieve conversation history.
        List<Message> history = messageService.getChatMessages(
                chatId,
                ownerEmail
        );

        // 3. Build the prompt with conversation context.
        StringBuilder prompt = new StringBuilder();

        prompt.append(
                "You are a helpful, friendly AI chatbot. "
                + "Answer clearly and accurately. "
                + "Use the conversation history to understand context.\n\n"
        );

        for (Message message : history) {

            if ("USER".equals(message.getRole())) {
                prompt.append("User: ");
            } else {
                prompt.append("Assistant: ");
            }

            prompt.append(message.getContent()).append("\n");
        }

        prompt.append("Assistant:");

        // 4. Generate the AI response.
        String aiReply = geminiService.generateResponse(
                prompt.toString()
        );

        // 5. Save the assistant response.
        Message assistantMessage = messageService.saveMessage(
                chatId,
                ownerEmail,
                "ASSISTANT",
                aiReply
        );

        // 6. Return both messages.
        return new ChatbotResponse(
                toResponse(userMessage),
                toResponse(assistantMessage)
        );
    }

    private MessageResponse toResponse(Message message) {

        return new MessageResponse(
                message.getId(),
                message.getChatId(),
                message.getRole(),
                message.getContent(),
                message.getCreatedAt()
        );
    }
}
