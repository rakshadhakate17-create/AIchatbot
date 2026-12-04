package com.AIChatbot.backend.controller;

import com.AIChatbot.backend.dto.ChatbotResponse;
import com.AIChatbot.backend.dto.WebSocketChatRequest;
import com.AIChatbot.backend.service.ChatbotService;

import jakarta.validation.Valid;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.handler.annotation.MessageExceptionHandler;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.annotation.SendToUser;
import org.springframework.stereotype.Controller;

import java.security.Principal;
import java.util.Map;

@Controller
public class ChatWebSocketController {

    private static final Logger logger =
            LoggerFactory.getLogger(ChatWebSocketController.class);

    private final ChatbotService chatbotService;
    private final SimpMessagingTemplate messagingTemplate;

    public ChatWebSocketController(
            ChatbotService chatbotService,
            SimpMessagingTemplate messagingTemplate) {

        this.chatbotService = chatbotService;
        this.messagingTemplate = messagingTemplate;
    }

    @MessageMapping("/chat.send")
    public void sendMessage(
            @Valid @Payload WebSocketChatRequest request,
            Principal principal) {

        if (principal == null) {
            throw new IllegalStateException(
                    "Authenticated user is required");
        }

        ChatbotResponse response = chatbotService.processMessage(
                request.chatId(),
                principal.getName(),
                request.content()
        );

        messagingTemplate.convertAndSendToUser(
                principal.getName(),
                "/queue/chat",
                response
        );
    }

    @MessageExceptionHandler
    @SendToUser(value = "/queue/errors", broadcast = false)
    public Map<String, String> handleException(Exception exception) {

        logger.error("WebSocket message processing failed", exception);

        String message = "Unable to process your message.";

        if (exception instanceof IllegalArgumentException) {
            message = exception.getMessage();
        }

        return Map.of("message", message);
    }
}