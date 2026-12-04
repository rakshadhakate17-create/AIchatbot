
package com.AIChatbot.backend.controller;

import com.AIChatbot.backend.dto.ChatbotResponse;
import com.AIChatbot.backend.dto.FeedbackRequest;
import com.AIChatbot.backend.dto.MessageResponse;
import com.AIChatbot.backend.dto.SendMessageRequest;
import com.AIChatbot.backend.entity.Message;
import com.AIChatbot.backend.service.ChatbotService;
import com.AIChatbot.backend.service.MessageService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/messages")
@CrossOrigin(origins = "http://localhost:5173")
public class MessageController {

    private final MessageService messageService;
    private final ChatbotService chatbotService;

    public MessageController(
            MessageService messageService,
            ChatbotService chatbotService) {

        this.messageService = messageService;
        this.chatbotService = chatbotService;
    }

    // Send message and receive AI response
    @PostMapping("/chat")
    public ResponseEntity<ChatbotResponse> chat(
		@Valid @RequestBody SendMessageRequest request,
            Principal principal) {

        ChatbotResponse response = chatbotService.processMessage(
                request.getChatId(),
                principal.getName(),
                request.getContent()
        );

        return ResponseEntity.ok(response);
    }

    // Get conversation history
    @GetMapping("/chat/{chatId}")
    public ResponseEntity<List<MessageResponse>> getChatMessages(
            @PathVariable String chatId,
            Principal principal) {

        List<MessageResponse> messages = messageService
                .getChatMessages(chatId, principal.getName())
                .stream()
                .map(message -> new MessageResponse(
                        message.getId(),
                        message.getChatId(),
                        message.getRole(),
                        message.getContent(),
                        message.getFeedback(),
                        message.getCreatedAt()
                ))
                .toList();

        return ResponseEntity.ok(messages);
    }

    // Save a message without generating an AI reply
    @PostMapping
    public ResponseEntity<MessageResponse> saveMessage(
		@Valid @RequestBody SendMessageRequest request,
            Principal principal) {

        Message message = messageService.saveMessage(
                request.getChatId(),
                principal.getName(),
                "USER",
                request.getContent()
        );

        MessageResponse response = new MessageResponse(
                message.getId(),
                message.getChatId(),
                message.getRole(),
                message.getContent(),
                message.getCreatedAt()
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // Update Like/Dislike feedback on an AI response.
    @PutMapping("/{messageId}/feedback")
    public ResponseEntity<MessageResponse> updateFeedback(
            @PathVariable String messageId,
            @Valid @RequestBody FeedbackRequest request,
            Principal principal) {

        Message message = messageService.updateFeedback(
                messageId,
                principal.getName(),
                request.feedback()
        );

        MessageResponse response = new MessageResponse(
                message.getId(),
                message.getChatId(),
                message.getRole(),
                message.getContent(),
                message.getFeedback(),
                message.getCreatedAt()
        );

        return ResponseEntity.ok(response);
    }
}
