package com.cario.backend.payment;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * FR-5.1 payment options. Uses seed reservation 3 (pending, no rental yet):
 * it is confirmed and turned into a rental before each test, the way the app's checkout does.
 * Each test is rolled back, so the seed data stays intact.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class PaymentMethodTests {

    @Autowired
    private MockMvc mockMvc;

    private int rentalId;

    @BeforeEach
    void createRental() throws Exception {
        mockMvc.perform(patch("/api/reservations/3/confirm")).andExpect(status().isOk());
        String rental = mockMvc.perform(post("/api/rentals/reservation/3"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        rentalId = JsonPath.read(rental, "$.rentalId");
    }

    private String pay(String method) throws Exception {
        return mockMvc.perform(post("/api/payments/rental/" + rentalId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"method\": \"" + method + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.method").value(method))
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andReturn().getResponse().getContentAsString();
    }

    @Test
    void mobilePayPayment_canBeCreatedAndProcessed() throws Exception {
        Integer paymentId = JsonPath.read(pay("MOBILEPAY"), "$.paymentId");

        mockMvc.perform(patch("/api/payments/" + paymentId + "/process"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.method").value("MOBILEPAY"))
                .andExpect(jsonPath("$.status").value("PAID"))
                // What the receipt shows (FR-4.1): daily rate x days, no extra fees.
                // Seed reservation 3: VW Transporter at 700.00/day, 15-18 Nov = 3 days
                .andExpect(jsonPath("$.amount").value(2100.0))
                .andExpect(jsonPath("$.paymentDate").exists());
    }

    @Test
    void cardPayment_stillWorks() throws Exception {
        pay("CREDIT_CARD");
    }

    @Test
    void paymentWithoutMethod_isRejected() throws Exception {
        mockMvc.perform(post("/api/payments/rental/" + rentalId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());
    }
}
