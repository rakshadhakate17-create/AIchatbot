package com.AIChatbot.backend.dto;

public record UserSettingsResponse(
        String chatbotName,
        String theme
) {}