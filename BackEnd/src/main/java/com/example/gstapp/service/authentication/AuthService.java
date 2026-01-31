package com.example.gstapp.service.authentication;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import com.example.gstapp.dto.authentication.AuthRequestDTO;
import com.example.gstapp.dto.authentication.AuthResponseDTO;
import com.example.gstapp.dto.authentication.RegisterRequestDTO;
import com.example.gstapp.dto.authentication.UpdateResponseDto;
import com.example.gstapp.exception.BusinessRuleException;
import com.example.gstapp.exception.ValidationException;
import com.example.gstapp.model.Kyc.kyc;
import com.example.gstapp.model.authentication.PasswordResetToken;
import com.example.gstapp.model.authentication.User;
import com.example.gstapp.model.enums.Role;
import com.example.gstapp.repository.authentication.PasswordResetTokenRepository;
import com.example.gstapp.repository.authentication.UserRepository;
import com.example.gstapp.util.JwtUtil;
import com.example.gstapp.service.authentication.EmailService;
import com.example.gstapp.validator.AuthValidator;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.modelmapper.ModelMapper;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.example.gstapp.util.constants.ExceptionMessageConstants.*;

/**
 * Service class for handling User Authentication and Account Management.
 * <p>
 * Responsibilities include:
 * <ul>
 * <li>User Registration</li>
 * <li>Login & Token Generation</li>
 * <li>Password Reset flows</li>
 * <li>Profile Updates</li>
 * </ul>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final EmailService emailService;
    private final UserRepository userRepository;
    private final AuthValidator validator;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtUtil jwtUtil;
    private final ModelMapper modelMapper;

    // Secret pepper loaded from environment variables to enhance password security
    private static final String PEPPER = System.getenv("PASSWORD_PEPPER");

    /**
     * Registers a new user in the system.
     * <p>
     * This method performs business validation (duplicate checks), hashes the
     * password
     * with a secret pepper, and saves the user entity.
     *
     * @param request The registration details (DTO) containing username, email,
     *                password, etc.
     * @throws BusinessRuleException If the username or email is already taken.
     * @throws ValidationException   If the password does not meet complexity
     *                               requirements.
     */
    @Transactional
    public void register(RegisterRequestDTO request) {
        // Validates User Registration request
        validator.validateRegisterRequest(request);

        // Securing password using password encoder and PEPPER
        String rawPassword = request.getPassword();
        String passwordWithPepper = rawPassword + (PEPPER != null ? PEPPER : "");
        String hashedPassword = passwordEncoder.encode(passwordWithPepper);

        Role assignedRole = (request.getRole() == null) ? Role.MERCHANT : Role.valueOf(request.getRole());

        User user = modelMapper.map(request, User.class);
        user.setPassword(hashedPassword);
        user.setRole(assignedRole);
        user.setVerified(false);

        String otp = generateOtp();
        LocalDateTime expiry = LocalDateTime.now().plusMinutes(5);

        user.setOtp(otp);
        user.setOtpExpiry(expiry);
        log.info("Created new user with username {} for email {}", request.getUsername(), request.getEmail());

        // 2️⃣ Auto-create empty KYC
        kyc kyc = new kyc();
        kyc.setUser(user);
        kyc.setVerified(false);
        kyc.setVerificationStatus("PENDING");
        kyc.setCreatedAt(LocalDateTime.now());

        // 3️⃣ Attach KYC to user
        user.setKyc(kyc);
        userRepository.save(user);

        emailService.sendOtpEmail(user.getEmail(), otp);
        log.info("OTP sent to email: {} for new user: {}", user.getEmail(), request.getUsername());
    }

    /**
     * Authenticates a user and generates a JWT token.
     *
     * @param request The login credentials (username and password).
     * @return AuthResponseDTO containing the JWT token and user profile details.
     * @throws AuthenticationException If authentication fails.
     */
    public Map<String, String> authenticate(AuthRequestDTO request) {
        // 1. Append pepper before authentication attempt
        String passwordWithPepper = request.getPassword() + (PEPPER != null ? PEPPER : "");

        // 2. Authenticate via Spring Security
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getUsername(),
                        passwordWithPepper));

        // 3. Fetch User (Guaranteed to exist if authentication succeeded)
        User user = userRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new BusinessRuleException(INVALID_CREDENTIALS));

        // 4. Generate Token
        // String token = jwtUtil.generateToken(user);

        // 5. Generate and send OTP for verification
        String otp = generateOtp();
        LocalDateTime expiry = LocalDateTime.now().plusMinutes(5);
        user.setOtp(otp);
        user.setOtpExpiry(expiry);
        userRepository.save(user);

        // Send OTP email
        emailService.sendOtpEmail(user.getEmail(), otp);
        log.info("OTP sent to email: {} for user: {}", user.getEmail(), request.getUsername());

        log.info("Login user with username : {}", request.getUsername());
        return Map.of("Message", "Otp sent to registered email");
    }

    /**
     * Initiates the "Forgot Password" flow.
     * <p>
     * Generates a time-bound reset token and sends it via email.
     * If the email is not found, an exception is thrown to prevent enumeration
     * attacks (optional).
     *
     * @param email The email address of the user requesting the reset.
     * @throws UsernameNotFoundException If the email does not exist in the system.
     */
    @Transactional
    public void forgotPassword(String email) {
        userRepository.findByEmail(email)
                .orElseThrow(() -> new UsernameNotFoundException(USER_NOT_FOUND_EMAIL + email));

        // Check if a token was recently created (within last 2 minutes) to prevent spam
        Optional<PasswordResetToken> existingToken = passwordResetTokenRepository.findByEmail(email);
        if (existingToken.isPresent()) {
            PasswordResetToken existing = existingToken.get();
            LocalDateTime twoMinutesAgo = LocalDateTime.now().minusMinutes(2);

            // If token was created recently and email was already sent, don't send again
            if (existing.getCreatedAt() != null &&
                    existing.getCreatedAt().isAfter(twoMinutesAgo) &&
                    Boolean.TRUE.equals(existing.getEmailSent())) {
                log.warn(
                        "Password reset email was recently sent to: {} (within last 2 minutes). Skipping duplicate send.",
                        email);
                return; // Don't send duplicate email
            }

            // Delete old token
            passwordResetTokenRepository.delete(existing);
        }

        // Generate unique reset token and save (15 minutes expiry)
        String token = UUID.randomUUID().toString();
        PasswordResetToken prt = new PasswordResetToken(token, email, LocalDateTime.now().plusMinutes(15));
        prt.setEmailSent(false); // Initialize as not sent
        passwordResetTokenRepository.save(prt);

        // Send reset link email with token (only if not already sent)
        if (!Boolean.TRUE.equals(prt.getEmailSent())) {
            emailService.sendResetEmail(email, token);
            // Mark as sent to prevent duplicates
            prt.setEmailSent(true);
            passwordResetTokenRepository.save(prt);
            log.info("Password reset email sent to: {} with token created at: {}", email, prt.getCreatedAt());
        }

        // Send reset link email with token
        emailService.sendResetEmail(email, token);
        log.info("Sending forgot password email to user email : {}", email);

    }

    /**
     * Resets the user's password using a valid reset token.
     *
     * @param token       The UUID token received via email.
     * @param newPassword The new password to set.
     * @throws IllegalArgumentException If the token is invalid or expired.
     */
    @Transactional
    public void resetPassword(String token, String newPassword) {
        PasswordResetToken passwordResetToken = passwordResetTokenRepository.findByToken(token)
                .orElseThrow(() -> new IllegalArgumentException(TOKEN_INVALID));

        if (passwordResetToken.getExpiryDate().isBefore(LocalDateTime.now())) {
            throw new IllegalArgumentException(TOKEN_EXPIRED);
        }

        User user = userRepository.findByEmail(passwordResetToken.getEmail())
                .orElseThrow(() -> new UsernameNotFoundException(USER_NOT_FOUND_GENERIC));

        String passwordWithPepper = newPassword + (PEPPER != null ? PEPPER : "");
        user.setPassword(passwordEncoder.encode(passwordWithPepper));
        userRepository.save(user);

        passwordResetTokenRepository.delete(passwordResetToken);
        log.info("Updated password for user with username : {}", user.getUsername());
    }

    /**
     * Updates user profile fields dynamically based on a map of changes.
     * <p>
     * Handles sensitive checks like ensuring a new email isn't already taken by
     * another user.
     *
     * @param username The username of the user being updated.
     * @param updates  A map of field names to new values (e.g., "email" ->
     *                 "new@mail.com").
     * @return The updated User entity.
     * @throws BusinessRuleException If the update violates business rules (e.g.,
     *                               email collision).
     */
    @Transactional
    public UpdateResponseDto updateUser(String username, Map<String, String> updates) {
        User user = getUserByUsername(username);

        // Validate User for updates
        validator.validateUserUpdates(user, updates);

        log.info("Update User Keys: {}", updates.keySet());
        if (updates.containsKey("logoBase64")) {
            log.info("Logo Base64 content length: {}",
                    updates.get("logoBase64") != null ? updates.get("logoBase64").length() : "null");
        } else {
            log.info("No logoBase64 key in updates");
        }

        // Apply User
        applyUpdates(user, updates);

        // Save User
        userRepository.save(user);

        log.info("Updated user details for user with username : {}", user.getUsername());
        // Return Mapped Dto
        return modelMapper.map(user, UpdateResponseDto.class);
    }

    // ==================================================================================
    // PRIVATE HELPER METHODS
    // ==================================================================================

    // Validate a reset token without changing the password
    public void validateResetToken(String token) {
        PasswordResetToken passwordResetToken = passwordResetTokenRepository.findByToken(token)
                .orElseThrow(() -> new IllegalArgumentException(TOKEN_INVALID));

        if (passwordResetToken.getExpiryDate().isBefore(LocalDateTime.now())) {
            throw new IllegalArgumentException(TOKEN_EXPIRED);
        }
    }

    /**
     * Retrieves a User entity by username.
     *
     * @param username The username to search for.
     * @return The User entity.
     * @throws UsernameNotFoundException If the user is not found.
     */
    public User getUserByUsername(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new UsernameNotFoundException(USER_NOT_FOUND_USERNAME + username));
    }

    public User getUserById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new UsernameNotFoundException("User not found with id: " + id));
    }

    /**
     * Applies dynamic updates from the map to the User entity.
     * Only whitelisted fields are processed.
     */
    private void applyUpdates(User user, Map<String, String> updates) {
        if (updates.containsKey("email"))
            user.setEmail(updates.get("email").trim());
        if (updates.containsKey("phoneNumber"))
            user.setPhoneNumber(updates.get("phoneNumber").trim());
        if (updates.containsKey("businessName"))
            user.setBusinessName(updates.get("businessName").trim());

        // Merchant profile updates
        if (updates.containsKey("gstin"))
            user.setGstIn(updates.get("gstin"));
        if (updates.containsKey("phoneNumber2"))
            user.setPhoneNumber2(updates.get("phoneNumber2"));
        if (updates.containsKey("businessAddress"))
            user.setBusinessAddress(updates.get("businessAddress"));
        if (updates.containsKey("pincode"))
            user.setPinCode(updates.get("pincode"));
        if (updates.containsKey("businessDescription"))
            user.setBusinessDescription(updates.get("businessDescription"));
        if (updates.containsKey("state"))
            user.setState(updates.get("state"));
        if (updates.containsKey("businessType"))
            user.setBusinessType(updates.get("businessType"));
        if (updates.containsKey("businessCategory"))
            user.setBusinessCategory(updates.get("businessCategory"));

        // Signature
        if (updates.containsKey("signatureBase64")) {
            user.setSignatureBase64(updates.get("signatureBase64"));
        }
        if (updates.containsKey("signatureUrl")) {
            user.setSignatureUrl(updates.get("signatureUrl"));
        }

        // ✅ Logo
        if (updates.containsKey("logoBase64")) {
            user.setLogoBase64(updates.get("logoBase64"));
        }
        if (updates.containsKey("logoUrl")) {
            user.setLogoUrl(updates.get("logoUrl"));
        }

    }

    /**
     * Maps the User entity and JWT token into the response DTO.
     */
    private AuthResponseDTO buildLoginResponse(User user, String token) {
        AuthResponseDTO authResponseDTO = modelMapper.map(user, AuthResponseDTO.class);
        authResponseDTO.setToken(token);
        authResponseDTO.setRole(user.getRole().name());
        return authResponseDTO;
    }

    private String generateOtp() {
        int otpLength = 6;
        StringBuilder otp = new StringBuilder();
        for (int i = 0; i < otpLength; i++) {
            int digit = (int) (Math.random() * 10);
            otp.append(digit);
        }
        return otp.toString();
    }

    public AuthResponseDTO varifyOtp(String identifier, String otp) {
        User user = userRepository.findByEmail(identifier)
                .or(() -> userRepository.findByUsername(identifier))
                .orElseThrow(() -> new UsernameNotFoundException(USER_NOT_FOUND_EMAIL + identifier));

        if (user.getOtp() != null && user.getOtp().equals(otp) && user.getOtpExpiry() != null
                && user.getOtpExpiry().isAfter(LocalDateTime.now())) {
            user.setOtp(null);
            user.setOtpExpiry(null);
            user.setVerified(true);
            userRepository.save(user);
            String token = jwtUtil.generateToken(user);
            return buildLoginResponse(user, token);
        } else {
            return null;
        }
    }

    public void resendOtp(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new UsernameNotFoundException(USER_NOT_FOUND_EMAIL + email));

        String otp = generateOtp();
        LocalDateTime expiry = LocalDateTime.now().plusMinutes(5);

        user.setOtp(otp);
        user.setOtpExpiry(expiry);
        userRepository.save(user);

        emailService.sendOtpEmail(user.getEmail(), otp);
        log.info("Resent OTP email to user email : {}", email);
    }
}
