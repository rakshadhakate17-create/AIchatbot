
package com.AIChatbot.backend.dto;

public class ChatbotResponse {

    private MessageResponse userMessage;
    private MessageResponse assistantMessage;

    public ChatbotResponse() {
    }

    public ChatbotResponse(
            MessageResponse userMessage,
            MessageResponse assistantMessage) {

        this.userMessage = userMessage;
        this.assistantMessage = assistantMessage;
    }

    public MessageResponse getUserMessage() {
        return userMessage;
    }

    public void setUserMessage(MessageResponse userMessage) {
        this.userMessage = userMessage;
    }

    public MessageResponse getAssistantMessage() {
        return assistantMessage;
    }

    public void setAssistantMessage(MessageResponse assistantMessage) {
        this.assistantMessage = assistantMessage;
    }
}
