package com.cario.backend.user;

import com.cario.backend.reservation.ReservationRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * FR-6.2 (edit profile) and FR-6.3 (delete profile) against the seed data in data.sql:
 * user 1 John Doe owns reservation 1, user 2 is jane@example.com.
 * Each test runs in a transaction that is rolled back, so the seed data stays intact.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class UserProfileTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserInfoRepository userRepository;

    @Autowired
    private ReservationRepository reservationRepository;

    private static String profileJson(String firstName, String lastName, String email) {
        return """
                {"firstName": "%s", "lastName": "%s", "email": "%s"}
                """.formatted(firstName, lastName, email);
    }

    private static String profileJson(String firstName, String lastName, String email, String phone) {
        return """
                {"firstName": "%s", "lastName": "%s", "email": "%s", "phone": "%s"}
                """.formatted(firstName, lastName, email, phone);
    }

    @Test
    void editProfile_withoutPassword_updatesNameAndEmail() throws Exception {
        mockMvc.perform(put("/auth/users/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(profileJson("Johnny", "Doe", "johnny@example.com")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.firstName").value("Johnny"))
                .andExpect(jsonPath("$.email").value("johnny@example.com"))
                .andExpect(jsonPath("$.password").doesNotExist());

        UserInfo saved = userRepository.findById(1).orElseThrow();
        assertThat(saved.getFirstName()).isEqualTo("Johnny");
        assertThat(new BCryptPasswordEncoder().matches("password123", saved.getPassword())).isTrue();
    }

    @Test
    void editProfile_savesPhoneNumber() throws Exception {
        mockMvc.perform(put("/auth/users/2")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(profileJson("Jane", "Smith", "jane@example.com", "+45 87 65 43 21")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phone").value("+45 87 65 43 21"));
    }

    @Test
    void editProfile_withEmptyPhone_removesIt() throws Exception {
        mockMvc.perform(put("/auth/users/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(profileJson("John", "Doe", "john@example.com", "")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phone").doesNotExist());

        assertThat(userRepository.findById(1).orElseThrow().getPhone()).isNull();
    }

    @Test
    void editProfile_withInvalidPhone_isRejected() throws Exception {
        mockMvc.perform(put("/auth/users/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(profileJson("John", "Doe", "john@example.com", "call me")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void editProfile_withEmailOfAnotherUser_isRejected() throws Exception {
        mockMvc.perform(put("/auth/users/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(profileJson("John", "Doe", "jane@example.com")))
                .andExpect(status().isConflict());
    }

    @Test
    void editProfile_withBlankName_isRejected() throws Exception {
        mockMvc.perform(put("/auth/users/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(profileJson("", "Doe", "john@example.com")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void deleteProfile_ofUserWithReservation_removesUserAndKeepsBooking() throws Exception {
        assertThat(reservationRepository.findByUser_UserId(1)).isNotEmpty();

        mockMvc.perform(delete("/auth/users/1"))
                .andExpect(status().isNoContent());

        assertThat(userRepository.findById(1)).isEmpty();
        assertThat(reservationRepository.findByUser_UserId(1)).isEmpty();
        assertThat(reservationRepository.findById(1)).isPresent();
        mockMvc.perform(get("/auth/users/1")).andExpect(status().isNotFound());
    }

    @Test
    void deleteProfile_ofUnknownUser_returnsNotFound() throws Exception {
        mockMvc.perform(delete("/auth/users/9999"))
                .andExpect(status().isNotFound());
    }
}
