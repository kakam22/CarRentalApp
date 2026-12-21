package com.cario.backend.vehicle;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * FR-3.1 (available cars) and FR-3.2 (car details) against the seed data in data.sql:
 * vehicle 1 Toyota Yaris is available, manual and diesel; vehicle 2 BMW X5 is rented.
 * Each test is rolled back, so the seed data stays intact.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class VehicleAvailabilityTests {

    @Autowired
    private MockMvc mockMvc;

    private static String reservationJson(int vehicleId) {
        return """
                {"user": {"userId": 1}, "vehicle": {"vehicleId": %d},
                 "pickupLocation": {"locationId": 1}, "returnLocation": {"locationId": 1},
                 "pickupDate": "2027-01-10", "returnDate": "2027-01-13"}
                """.formatted(vehicleId);
    }

    @Test
    void sampleData_hasEnoughCarsToBrowse() throws Exception {
        mockMvc.perform(get("/api/vehicles"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(17));
        mockMvc.perform(get("/api/vehicles/status/AVAILABLE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(14));
    }

    @Test
    void vehicle_includesGearboxAndFuel() throws Exception {
        mockMvc.perform(get("/api/vehicles/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.transmission").value("MANUAL"))
                .andExpect(jsonPath("$.fuel").value("DIESEL"));
    }

    @Test
    void bookingAnAvailableCar_works() throws Exception {
        mockMvc.perform(post("/api/reservations")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reservationJson(1)))
                .andExpect(status().isOk());
    }

    @Test
    void bookingACarThatIsTaken_returnsConflict() throws Exception {
        mockMvc.perform(post("/api/reservations")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reservationJson(2)))
                .andExpect(status().isConflict());
    }
}
