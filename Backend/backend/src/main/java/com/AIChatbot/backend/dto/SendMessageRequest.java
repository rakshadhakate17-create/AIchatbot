
package com.AIChatbot.backend.dto;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class SendMessageRequest {

    private String chatId;
    @NotBlank(message = "Message content cannot be empty")
    @Size(max = 10000, message = "Message cannot exceed 10000 characters")
    private String content;
    public SendMessageRequest() {
    }

    public String getChatId() {
        return chatId;
    }

    public void setChatId(String chatId) {
        this.chatId = chatId;
    }

    public String getContent() {
        return content;
    }

    public void setContent(String content) {
        this.content = content;
    }
}
