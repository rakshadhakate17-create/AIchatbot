
package com.AIChatbot.backend.dto;

import jakarta.validation.constraints.Size;

public class CreateChatRequest {

    @Size(max = 100, message = "Chat title cannot exceed 100 characters")
    private String title;

    public CreateChatRequest() {
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }
}
