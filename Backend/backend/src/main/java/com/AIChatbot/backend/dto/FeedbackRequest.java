package com.AIChatbot.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record FeedbackRequest(
    @NotBlank(message = "Feedback is required")
    @Pattern(
        regexp = "LIKE|DISLIKE",
        message = "Feedback must be LIKE or DISLIKE"
    )
    String feedback
) {
}
