
package com.AIChatbot.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class UpdateChatRequest {

    @NotBlank(message = "Chat title cannot be empty")
    @Size(min = 2, max = 100, message = "Chat title must be between 2 and 100 characters")
    private String title;

    public UpdateChatRequest() {
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }
}
