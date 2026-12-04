package com.AIChatbot.backend.service;

import com.AIChatbot.backend.exception.GeminiServiceException;
import com.google.genai.Client;
import com.google.genai.types.GenerateContentResponse;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class GeminiService {

    private static final Logger log =
            LoggerFactory.getLogger(GeminiService.class);

    private final Client geminiClient;

    @Value("${gemini.model:gemini-3.1-flash-lite}")
    private String model;

    @Value("${gemini.fallback-model:gemini-3.5-flash-lite}")
    private String fallbackModel;

    public GeminiService(Client geminiClient) {
        this.geminiClient = geminiClient;
    }

    public String generateResponse(String prompt) {

        if (prompt == null || prompt.isBlank()) {
            throw new IllegalArgumentException(
                    "Prompt cannot be empty");
        }

        try {
            return generateWithModel(model, prompt);

        } catch (Exception primaryException) {

            if (model.equals(fallbackModel)) {
                throw new GeminiServiceException(
                        "Gemini is temporarily unavailable. Please try again later.",
                        primaryException
                );
            }

            log.warn(
                    "Primary Gemini model {} failed. Trying fallback model {}.",
                    model,
                    fallbackModel
            );

            try {
                return generateWithModel(fallbackModel, prompt);

            } catch (Exception fallbackException) {

                fallbackException.addSuppressed(primaryException);

                log.error(
                        "Both Gemini models failed. Primary: {}, Fallback: {}",
                        model,
                        fallbackModel,
                        fallbackException
                );

                throw new GeminiServiceException(
                        "Gemini is temporarily unavailable. Please try again later.",
                        fallbackException
                );
            }
        }
    }

    private String generateWithModel(
            String selectedModel,
            String prompt) {

        GenerateContentResponse response =
                geminiClient.models.generateContent(
                        selectedModel,
                        prompt,
                        null
                );

        String answer = response.text();

        if (answer == null || answer.isBlank()) {
            throw new GeminiServiceException(
                    "Gemini returned an empty response.",
                    null
            );
        }

        return answer.trim();
    }
}
