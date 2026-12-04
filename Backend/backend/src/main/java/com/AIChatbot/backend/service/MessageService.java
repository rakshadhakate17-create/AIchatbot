
package com.AIChatbot.backend.service;

import com.AIChatbot.backend.entity.Chat;
import com.AIChatbot.backend.entity.Message;
import com.AIChatbot.backend.repository.MessageRepository;

import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class MessageService {

    private final MessageRepository messageRepository;
    private final ChatService chatService;

    public MessageService(
            MessageRepository messageRepository,
            ChatService chatService) {

        this.messageRepository = messageRepository;
        this.chatService = chatService;
    }

    public Message saveMessage(
            String chatId,
            String ownerEmail,
            String role,
            String content) {

        // Verify that this chat belongs to the logged-in user.
        Chat chat = chatService.getChatById(chatId, ownerEmail);

        if (content == null || content.isBlank()) {
            throw new IllegalArgumentException("Message cannot be empty");
        }

        if (!"USER".equals(role) && !"ASSISTANT".equals(role)) {
            throw new IllegalArgumentException("Invalid message role");
        }

        Message message = new Message(
                chatId,
                ownerEmail,
                role,
                content.trim()
        );

        Message savedMessage = messageRepository.save(message);

        chat.setUpdatedAt(LocalDateTime.now());
        chatService.updateChatTitleIfNew(chat, role, content);

        return savedMessage;
    }

    public List<Message> getChatMessages(
            String chatId,
            String ownerEmail) {

        chatService.getChatById(chatId, ownerEmail);

        return messageRepository
                .findByChatIdAndOwnerEmailOrderByCreatedAtAsc(
                        chatId,
                        ownerEmail
                );
    }


    // Save Like/Dislike feedback for an AI response owned by this user.
    public Message updateFeedback(
            String messageId,
            String ownerEmail,
            String feedback) {

        Message message = messageRepository.findById(messageId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Message not found"));

        if (!ownerEmail.equals(message.getOwnerEmail())) {
            throw new IllegalArgumentException(
                    "You cannot rate this message");
        }

        if (!"ASSISTANT".equals(message.getRole())) {
            throw new IllegalArgumentException(
                    "Only AI responses can receive feedback");
        }

        message.setFeedback(feedback);
        return messageRepository.save(message);
    }
    public void deleteChatMessages(String chatId, String ownerEmail) {

        chatService.getChatById(chatId, ownerEmail);

        messageRepository.deleteByChatIdAndOwnerEmail(
                chatId,
                ownerEmail
        );
    }
}
