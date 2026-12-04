
package com.AIChatbot.backend.dto;

import java.time.LocalDateTime;

public class MessageResponse {

    private String id;
    private String chatId;
    private String role;
    private String content;
    private String feedback;
    private LocalDateTime createdAt;

    public MessageResponse() {
    }

    public MessageResponse(
            String id,
            String chatId,
            String role,
            String content,
            LocalDateTime createdAt) {

        this.id = id;
        this.chatId = chatId;
        this.role = role;
        this.content = content;
        this.createdAt = createdAt;
    }


    public MessageResponse(
            String id,
            String chatId,
            String role,
            String content,
            String feedback,
            LocalDateTime createdAt) {

        this(id, chatId, role, content, createdAt);
        this.feedback = feedback;
    }
    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getChatId() {
        return chatId;
    }

    public void setChatId(String chatId) {
        this.chatId = chatId;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public String getContent() {
        return content;
    }

    public void setContent(String content) {
        this.content = content;
    }

    public String getFeedback() {
        return feedback;
    }

    public void setFeedback(String feedback) {
        this.feedback = feedback;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
