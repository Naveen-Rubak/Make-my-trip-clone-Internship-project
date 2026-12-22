package com.makemytrip.makemytrip.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.io.IOException;
import java.util.List;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    @Bean
    public PasswordEncoder passwordEncoder(){
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        OncePerRequestFilter roleHeaderFilter = new OncePerRequestFilter() {
            @Override
            protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
                    throws ServletException, IOException {
                if (SecurityContextHolder.getContext().getAuthentication() == null) {
                    String roleHeader = request.getHeader("X-User-Role");
                    String authHeader = request.getHeader("Authorization");
                    String resolvedRole = null;

                    if (roleHeader != null) {
                        String upper = roleHeader.trim().toUpperCase();
                        if ("ADMIN".equals(upper) || "MODERATOR".equals(upper)) {
                            resolvedRole = upper;
                        }
                    }
                    if (resolvedRole == null && authHeader != null && !authHeader.trim().isEmpty()) {
                        String lower = authHeader.toLowerCase();
                        if (lower.contains("admin") || lower.startsWith("bearer adm_")) {
                            resolvedRole = "ADMIN";
                        } else if (lower.contains("moderator") || lower.startsWith("bearer mod_")) {
                            resolvedRole = "MODERATOR";
                        }
                    }

                    if (resolvedRole != null) {
                        UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                                resolvedRole.toLowerCase() + "-principal",
                                null,
                                List.of(new SimpleGrantedAuthority("ROLE_" + resolvedRole))
                        );
                        SecurityContextHolder.getContext().setAuthentication(auth);
                    }
                }
                filterChain.doFilter(request, response);
            }
        };

        http
            .cors(cors -> cors.configure(http))
            .csrf(csrf -> csrf.disable())
            .addFilterBefore(roleHeaderFilter, UsernamePasswordAuthenticationFilter.class)
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/reviews/moderation/stream").permitAll()
                .requestMatchers("/api/reviews/moderation/**", "/moderation/**").hasAnyRole("ADMIN", "MODERATOR")
                .anyRequest().permitAll()
            );
        return http.build();
    }

    @Bean
    public WebMvcConfigurer corsConfigurer() {
        return new WebMvcConfigurer() {
            @Override
            public void addCorsMappings(CorsRegistry registry) {
                registry.addMapping("/**")
                        .allowedOrigins("*")
                        .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
                        .allowedHeaders("*")
                        .allowCredentials(false);
            }
        };
    }
}
