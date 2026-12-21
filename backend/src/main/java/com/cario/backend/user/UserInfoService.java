
package com.cario.backend.user;

import com.cario.backend.reservation.ReservationRepository;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import org.springframework.http.HttpStatus;

import java.util.List;

@Service
public class UserInfoService {

    private final UserInfoRepository repository;
    private final ReservationRepository reservationRepository;
    // NFR-S1: passwords are only stored as BCrypt hashes, never as plain text
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public UserInfoService(
            UserInfoRepository repository,
            ReservationRepository reservationRepository
    ) {
        this.repository = repository;
        this.reservationRepository = reservationRepository;
    }

    // Register new user
    public UserInfo addUser(UserInfo userInfo) {

        if (repository.existsByEmail(userInfo.getEmail())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email is already registered"
            );
        }

        userInfo.setPassword(passwordEncoder.encode(userInfo.getPassword()));
        return repository.save(userInfo);
    }

    // Login user: compare the typed password with the stored hash
    public UserInfo login(UserLoginRequest request) {

        UserInfo user = repository.findByEmail(request.getEmail())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid email or password"
                ));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid email or password"
            );
        }

        return user;
    }

    // Get all users
    public List<UserInfo> getAllUsers() {
        return repository.findAll();
    }

    // Get user by ID
    public UserInfo getUserById(Integer userId) {
        return repository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"
                ));
    }

    // Get user by email
    public UserInfo getUserByEmail(String email) {
        return repository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"
                ));
    }

    // Update user information
    @Transactional
    public UserInfo updateUser(
            Integer userId,
            UserUpdateRequest updatedUser
    ) {

        UserInfo existingUser = getUserById(userId);

        if (!existingUser.getEmail().equals(updatedUser.getEmail())
                && repository.existsByEmail(updatedUser.getEmail())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email is already registered"
            );
        }

        existingUser.setFirstName(updatedUser.getFirstName());
        existingUser.setLastName(updatedUser.getLastName());
        existingUser.setEmail(updatedUser.getEmail());
        String phone = updatedUser.getPhone();
        existingUser.setPhone(phone == null || phone.isBlank() ? null : phone.trim());

        return repository.save(existingUser);
    }

    // Delete user (FR-6.3). Reservations point to the customer, so they are
    // unlinked first: the booking records stay for the rental company, but no
    // longer refer to the deleted person.
    @Transactional
    public void deleteUser(Integer userId) {
        UserInfo user = getUserById(userId);
        reservationRepository.findByUser_UserId(userId)
                .forEach(reservation -> reservation.setUser(null));
        repository.delete(user);
    }
}
