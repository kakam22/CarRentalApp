package com.cario.backend.user;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * NFR-S1: passwords are stored as BCrypt hashes and login compares against the hash.
 * Seed users (data.sql) have the password "password123". Each test is rolled back.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class PasswordHashingTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserInfoRepository userRepository;

    private static String loginJson(String email, String password) {
        return """
                {"email": "%s", "password": "%s"}
                """.formatted(email, password);
    }

    @Test
    void register_storesAHashNotThePassword() throws Exception {
        mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"firstName": "Ana", "lastName": "Berg",
                                 "email": "ana@example.com", "password": "secret123"}
                                """))
                .andExpect(status().is2xxSuccessful())
                .andExpect(jsonPath("$.password").doesNotExist());

        String stored = userRepository.findByEmail("ana@example.com").orElseThrow().getPassword();
        assertThat(stored).isNotEqualTo("secret123").startsWith("$2a$");

        mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginJson("ana@example.com", "secret123")))
                .andExpect(status().isOk());
    }

    @Test
    void login_withSeedUserPassword_works() throws Exception {
        mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginJson("john@example.com", "password123")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("john@example.com"));
    }

    @Test
    void login_withWrongPassword_isRejected() throws Exception {
        mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginJson("john@example.com", "wrong-password")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void login_withTheStoredHashItself_isRejected() throws Exception {
        String hash = userRepository.findByEmail("john@example.com").orElseThrow().getPassword();
        mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginJson("john@example.com", hash)))
                .andExpect(status().isUnauthorized());
    }
}
