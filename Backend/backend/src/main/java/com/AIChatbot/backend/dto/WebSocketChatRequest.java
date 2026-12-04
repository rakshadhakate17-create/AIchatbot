package com.AIChatbot.backend.dto;

import jakarta.validation.constraints.NotBlank;

public record WebSocketChatRequest(

        @NotBlank(message = "Chat ID is required")
        String chatId,

        @NotBlank(message = "Message content cannot be empty")
        String content

) {}