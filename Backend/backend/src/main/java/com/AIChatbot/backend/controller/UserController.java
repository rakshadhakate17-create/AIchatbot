package com.AIChatbot.backend.controller;

import com.AIChatbot.backend.entity.User;
import com.AIChatbot.backend.dto.UserSettingsRequest;
import com.AIChatbot.backend.dto.UserSettingsResponse;
import jakarta.validation.Valid;
import java.security.Principal;
import com.AIChatbot.backend.service.UserService;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users")
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:5173"})
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<List<User>> getAllUsers() {
        return ResponseEntity.ok(userService.getAllUsers());
    }

    @GetMapping("/{id}")
    public ResponseEntity<User> getUserById(@PathVariable String id) {
        return userService.getUserById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Retrieve settings belonging to the authenticated user.
    @GetMapping("/me/settings")
    public ResponseEntity<UserSettingsResponse> getMySettings(
            Principal principal) {

        return ResponseEntity.ok(
                userService.getSettings(principal.getName())
        );
    }

    // Update settings belonging to the authenticated user.
    @PutMapping("/me/settings")
    public ResponseEntity<UserSettingsResponse> updateMySettings(
            @Valid @RequestBody UserSettingsRequest request,
            Principal principal) {

        return ResponseEntity.ok(
                userService.updateSettings(
                        principal.getName(),
                        request
                )
        );
    }
}