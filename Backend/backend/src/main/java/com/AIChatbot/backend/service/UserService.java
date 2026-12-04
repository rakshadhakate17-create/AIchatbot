
package com.AIChatbot.backend.service;

import com.AIChatbot.backend.entity.User;
import com.AIChatbot.backend.dto.UserSettingsRequest;
import com.AIChatbot.backend.dto.UserSettingsResponse;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import com.AIChatbot.backend.exception.EmailAlreadyExistsException;
import com.AIChatbot.backend.repository.UserRepository;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public User registerUser(User user) {

        if (userRepository.existsByEmail(user.getEmail())) {
	throw new EmailAlreadyExistsException("Email already registered");
        }

        user.setPassword(
            passwordEncoder.encode(user.getPassword())
        );

        user.setRole("USER");

        return userRepository.save(user);
    }

    public Optional<User> findByEmail(String email) {
        return userRepository.findByEmail(email);
    }

    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    public Optional<User> getUserById(String id) {
        return userRepository.findById(id);
    }

    public UserSettingsResponse getSettings(String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "User not found"
                        )
                );

        String name = user.getChatbotName();
        String theme = user.getTheme();

        if (name == null || name.isBlank()) {
            name = "AI Assistant";
        }

        if (theme == null || theme.isBlank()) {
            theme = "DARK";
        }

        return new UserSettingsResponse(name, theme);
    }

    public UserSettingsResponse updateSettings(
            String email,
            UserSettingsRequest request) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "User not found"
                        )
                );

        String name = request.chatbotName().trim();
        String theme = request.theme().trim().toUpperCase(
                java.util.Locale.ROOT
        );

        if (name.isBlank()) {
            throw new IllegalArgumentException(
                    "Chatbot name cannot be empty"
            );
        }

        if (!theme.equals("DARK") &&
                !theme.equals("LIGHT") &&
                !theme.equals("SYSTEM")) {

            throw new IllegalArgumentException(
                    "Invalid theme selected"
            );
        }

        user.setChatbotName(name);
        user.setTheme(theme);

        User savedUser = userRepository.save(user);

        return new UserSettingsResponse(
                savedUser.getChatbotName(),
                savedUser.getTheme()
        );
    }
}
