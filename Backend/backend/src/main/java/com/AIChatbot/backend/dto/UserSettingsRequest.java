package com.AIChatbot.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UserSettingsRequest(

        @NotBlank(message = "Chatbot name is required")
        @Size(max = 40, message = "Chatbot name cannot exceed 40 characters")
        String chatbotName,

        @NotBlank(message = "Theme is required")
        @Pattern(
                regexp = "(?i)^(DARK|LIGHT|SYSTEM)$",
                message = "Theme must be DARK, LIGHT, or SYSTEM"
        )
        String theme

) {}