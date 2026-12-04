
package com.AIChatbot.backend.repository;

import com.AIChatbot.backend.entity.Message;

import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface MessageRepository extends MongoRepository<Message, String> {

    List<Message> findByChatIdAndOwnerEmailOrderByCreatedAtAsc(
            String chatId,
            String ownerEmail
    );

    void deleteByChatIdAndOwnerEmail(String chatId, String ownerEmail);
}
