package com.cario.backend.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Body of PUT /auth/users/{userId} (FR-6.2 edit profile).
 * Only the profile fields: the password is not part of a profile edit,
 * so the app does not need to know or resend it.
 */
@Data
@AllArgsConstructor
@NoArgsConstructor
public class UserUpdateRequest {

    @NotBlank
    private String firstName;

    @NotBlank
    private String lastName;

    @Email
    @NotBlank
    private String email;

    // Optional: empty or missing removes the phone number
    @Pattern(regexp = "^(\\+?[0-9 ]{8,20})?$")
    private String phone;
}
