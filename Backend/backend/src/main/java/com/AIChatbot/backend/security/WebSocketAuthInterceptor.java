package com.AIChatbot.backend.security;

import java.util.List;

import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.stereotype.Component;

@Component
public class WebSocketAuthInterceptor implements ChannelInterceptor {

    private final JwtService jwtService;
    private final UserDetailsService userDetailsService;

    public WebSocketAuthInterceptor(
            JwtService jwtService,
            UserDetailsService userDetailsService) {

        this.jwtService = jwtService;
        this.userDetailsService = userDetailsService;
    }

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {

        StompHeaderAccessor accessor =
                MessageHeaderAccessor.getAccessor(
                        message, StompHeaderAccessor.class);

        if (accessor == null) {
            throw new BadCredentialsException(
                    "Invalid WebSocket message");
        }

        StompCommand command = accessor.getCommand();

        if (StompCommand.CONNECT.equals(command)) {

            String authorization =
                    accessor.getFirstNativeHeader("Authorization");

            if (authorization == null ||
                    !authorization.startsWith("Bearer ")) {

                throw new BadCredentialsException(
                        "Missing WebSocket authentication token");
            }

            String token = authorization.substring(7);

            String email;

            try {
                email = jwtService.extractUsername(token);
            } catch (Exception exception) {
                throw new BadCredentialsException("Invalid JWT token");
            }

            if (!jwtService.isTokenValid(token, email)) {
                throw new BadCredentialsException(
                        "Expired or invalid JWT token");
            }

            UserDetails userDetails =
                    userDetailsService.loadUserByUsername(email);

            Authentication authentication =
                    new UsernamePasswordAuthenticationToken(
                            userDetails,
                            null,
                            userDetails.getAuthorities());

            accessor.setUser(authentication);
        }

        if (StompCommand.SEND.equals(command) ||
                StompCommand.SUBSCRIBE.equals(command)) {

            if (accessor.getUser() == null) {
                throw new BadCredentialsException(
                        "WebSocket authentication required");
            }

            String destination = accessor.getDestination();

            if (StompCommand.SEND.equals(command)) {

                if (!"/app/chat.send".equals(destination)) {
                    throw new BadCredentialsException(
                            "Destination not permitted");
                }
            }

            if (StompCommand.SUBSCRIBE.equals(command)) {

                List<String> allowedDestinations = List.of(
                        "/user/queue/chat",
                        "/user/queue/errors"
                );

                if (destination == null ||
                        !allowedDestinations.contains(destination)) {

                    throw new BadCredentialsException(
                            "Subscription not permitted");
                }
            }
        }

        return message;
    }
}
