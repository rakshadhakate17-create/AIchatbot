
package com.AIChatbot.backend.controller;

import com.AIChatbot.backend.dto.ChatResponse;
import com.AIChatbot.backend.dto.CreateChatRequest;
import com.AIChatbot.backend.dto.UpdateChatRequest;
import com.AIChatbot.backend.entity.Chat;
import com.AIChatbot.backend.service.ChatService;
import com.AIChatbot.backend.service.MessageService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/chats")
@CrossOrigin(origins = "http://localhost:5173")
public class ChatController {

    private final ChatService chatService;
    private final MessageService messageService;

    public ChatController(
            ChatService chatService,
            MessageService messageService) {

        this.chatService = chatService;
        this.messageService = messageService;
    }

    // Create a new chat
    @PostMapping
    public ResponseEntity<ChatResponse> createChat(
            @Valid @RequestBody CreateChatRequest request,
            Principal principal) {

        Chat chat = chatService.createChat(
                principal.getName(),
                request.getTitle()
        );

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(toResponse(chat));
    }

    // Get all chats belonging to the logged-in user
    @GetMapping
    public ResponseEntity<List<ChatResponse>> getUserChats(
            Principal principal) {

        List<ChatResponse> chats = chatService
                .getUserChats(principal.getName())
                .stream()
                .map(this::toResponse)
                .toList();

        return ResponseEntity.ok(chats);
    }

    // Get a chat by ID
    @GetMapping("/{chatId}")
    public ResponseEntity<ChatResponse> getChatById(
            @PathVariable String chatId,
            Principal principal) {

        Chat chat = chatService.getChatById(
                chatId,
                principal.getName()
        );

        return ResponseEntity.ok(toResponse(chat));
    }

    // Update chat title
    @PutMapping("/{chatId}")
    public ResponseEntity<ChatResponse> updateChat(
            @PathVariable String chatId,
            @Valid @RequestBody UpdateChatRequest request,
            Principal principal) {

        Chat chat = chatService.updateChatTitle(
                chatId,
                principal.getName(),
                request.getTitle()
        );

        return ResponseEntity.ok(toResponse(chat));
    }

    // Delete chat and its messages
    @DeleteMapping("/{chatId}")
    public ResponseEntity<Void> deleteChat(
            @PathVariable String chatId,
            Principal principal) {

        String email = principal.getName();

        messageService.deleteChatMessages(chatId, email);
        chatService.deleteChat(chatId, email);

        return ResponseEntity.noContent().build();
    }

    // Convert Chat entity into response DTO
    private ChatResponse toResponse(Chat chat) {

        return new ChatResponse(
                chat.getId(),
                chat.getTitle(),
                chat.getCreatedAt(),
                chat.getUpdatedAt()
        );
    }
}
