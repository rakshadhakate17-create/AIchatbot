
package com.AIChatbot.backend.service;

import com.AIChatbot.backend.entity.Chat;
import com.AIChatbot.backend.repository.ChatRepository;

import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class ChatService {

    private final ChatRepository chatRepository;

    public ChatService(ChatRepository chatRepository) {
        this.chatRepository = chatRepository;
    }

    public Chat createChat(String ownerEmail, String title) {

        if (title == null || title.isBlank()) {
            title = "New Chat";
        }

        Chat chat = new Chat(ownerEmail, title.trim());

        return chatRepository.save(chat);
    }

    public List<Chat> getUserChats(String ownerEmail) {
        return chatRepository
                .findByOwnerEmailOrderByUpdatedAtDesc(ownerEmail);
    }

    public Chat getChatById(String chatId, String ownerEmail) {

        return chatRepository.findByIdAndOwnerEmail(chatId, ownerEmail)
                .orElseThrow(() ->
                        new RuntimeException("Chat not found"));
    }

    public Chat updateChatTitle(
            String chatId,
            String ownerEmail,
            String title) {

        if (title == null || title.isBlank()) {
            throw new IllegalArgumentException("Chat title cannot be empty");
        }

        Chat chat = getChatById(chatId, ownerEmail);

        chat.setTitle(title.trim());
        chat.setUpdatedAt(LocalDateTime.now());

        return chatRepository.save(chat);
    }

    public void deleteChat(String chatId, String ownerEmail) {

        Chat chat = getChatById(chatId, ownerEmail);

        chatRepository.delete(chat);
    }

public void updateChatTitleIfNew(
        Chat chat,
        String role,
        String content) {

    if ("USER".equals(role) &&
            "New Chat".equals(chat.getTitle())) {

        String title = content.trim();

        if (title.length() > 40) {
            title = title.substring(0, 40) + "...";
        }

        chat.setTitle(title);
    }

    chat.setUpdatedAt(LocalDateTime.now());

    chatRepository.save(chat);
}

}
