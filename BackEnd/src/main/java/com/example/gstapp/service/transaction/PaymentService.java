package com.example.gstapp.service.transaction;

import com.example.gstapp.dto.transaction.PaymentDTO;
import com.example.gstapp.model.customer.Customer;
import com.example.gstapp.model.customer.Supplier;
import com.example.gstapp.model.authentication.User;
import com.example.gstapp.model.transaction.PaymentIn;
import com.example.gstapp.model.transaction.PaymentOut;
import com.example.gstapp.repository.customer.CustomerRepository;
import com.example.gstapp.repository.customer.SupplierRepository;
import com.example.gstapp.repository.transaction.PaymentInRepository;
import com.example.gstapp.repository.transaction.PaymentOutRepository;
import com.example.gstapp.service.authentication.SecurityService;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.modelmapper.ModelMapper;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentService {

    private final SecurityService securityService;
    private final PaymentInRepository paymentInRepository;
    private final PaymentOutRepository paymentOutRepository;
    private final CustomerRepository customerRepository;
    private final SupplierRepository supplierRepository;
    private final ModelMapper mapper;

    /**
     * Creates a new payment transaction (either IN or OUT) based on the provided DTO and payment mode.
     * It identifies the current user, determines the party type (Customer or Supplier),
     * and saves the corresponding payment record while updating the party's balance.
     *
     * @param paymentDTO     The DTO containing payment details like party name, amount, etc.
     * @param paymentModeRaw A string representing the payment mode ("IN" or "OUT").
     * @return A map containing a success message.
     * @throws IllegalArgumentException if the payment mode or party type is invalid.
     */
    @Transactional
    public Map<String, Object> createNewPayment(PaymentDTO paymentDTO, String paymentModeRaw) {
        log.info(paymentDTO.toString());
        PaymentMode mode;
        try {
            mode = PaymentMode.valueOf(paymentModeRaw.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Invalid payment mode: " + paymentModeRaw);
        }
        User user = securityService.getCurrentUser();
        PartyType type;
        try {
            type = PartyType.valueOf(paymentDTO.getPartyType().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Invalid party type: " + paymentDTO.getPartyType());
        }
        switch (mode) {
            case IN -> savePaymentIn(paymentDTO, user, type);
            case OUT -> savePaymentOut(paymentDTO, user, type);
        }

        log.info("Successfully Created Payment for user {} in mode {}", user.getId(), mode.name());
        return Map.of("message", "Payment created successfully");
    }
    /**
     * Saves a "Payment In" transaction.
     * It maps the DTO to a {@link PaymentIn} entity, associates it with the correct party (Customer/Supplier),
     * updates the party's balance, and saves the record.
     *
     * @param dto  The payment data transfer object.
     * @param user The current authenticated user.
     * @param type The type of the party (CUSTOMER or SUPPLIER).
     */
    private void savePaymentIn(PaymentDTO dto, User user, PartyType type) {
        PaymentIn payment = mapper.map(dto, PaymentIn.class);
        payment.setReceivedAmount(dto.getAmount());
        switch (type) {
            case CUSTOMER -> {
                Customer customer = getOrCreateCustomer(dto,user);
                payment.setCustomer(customer);
                updatePartyBalance(customer, dto.getAmount().negate());
            }
            case SUPPLIER -> {
                Supplier supplier = getOrCreateSupplier(dto, user, "received");
                payment.setSupplier(supplier);
                updatePartyBalance(supplier, dto.getAmount().negate());
            }
        }
        payment.setUser(user);
        paymentInRepository.save(payment);
    }

    /**
     * Saves a "Payment Out" transaction.
     * It maps the DTO to a {@link PaymentOut} entity, associates it with the correct party (Customer/Supplier),
     * updates the party's balance, and saves the record.
     *
     * @param dto  The payment data transfer object.
     * @param user The current authenticated user.
     * @param type The type of the party (CUSTOMER or SUPPLIER).
     */
    private void savePaymentOut(PaymentDTO dto, User user, PartyType type) {
        PaymentOut payment = mapper.map(dto, PaymentOut.class);
        payment.setPaidAmount(dto.getAmount());
        switch (type) {
            case CUSTOMER -> {
                Customer customer = getOrCreateCustomer(dto,user);
                payment.setCustomer(customer);
                updatePartyBalance(customer, dto.getAmount().negate());
            }
            case SUPPLIER -> {
                Supplier supplier = getOrCreateSupplier(dto, user, "pay");
                payment.setSupplier(supplier);
                updatePartyBalance(supplier, dto.getAmount().negate());
            }
        }
        payment.setUser(user);
        paymentOutRepository.save(payment);
    }

    /**
     * Retrieves an existing customer by name for the current user, or creates a new one if not found.
     *
     * @param dto  The payment DTO containing party details.
     * @param user The current authenticated user.
     * @return The existing or newly created {@link Customer}.
     */
    private Customer getOrCreateCustomer(PaymentDTO dto, User user) {
        return customerRepository.findByNameAndUserId(dto.getPartyName(), user.getId())
                .orElseGet(() -> {
                    log.info("Customer not found. Creating new customer: {}", dto.getPartyName());
                    Customer newCustomer = new Customer(
                            dto.getPartyName(),
                            dto.getPartyPhoneNumber(),
                            dto.getPartyEmail(),
                            dto.getAmount(),
                            user
                    );
                    return customerRepository.save(newCustomer);
                });
    }

    /**
     * Retrieves an existing supplier by name for the current user, or creates a new one if not found.
     *
     * @param dto           The payment DTO containing party details.
     * @param user          The current authenticated user.
     * @param paymentStatus The initial payment status for a new supplier.
     * @return The existing or newly created {@link Supplier}.
     */
    private Supplier getOrCreateSupplier(PaymentDTO dto, User user, String paymentStatus) {
        return supplierRepository.findByNameAndUser(dto.getPartyName(), user)
                .orElseGet(() -> {
                    log.info("Supplier not found. Creating new supplier: {}", dto.getPartyName());
                    Supplier newSupplier = new Supplier(
                            dto.getPartyName(),
                            dto.getPartyPhoneNumber(),
                            dto.getPartyEmail(),
                            paymentStatus.toUpperCase(),
                            dto.getAmount(),
                            user
                    );
                    return supplierRepository.save(newSupplier);
                });
    }

    /**
     * Updates the balance for either a Customer or a Supplier.
     * To Subtract: Pass a negative BigDecimal (e.g., amount.negate()).
     * To Add: Pass a positive BigDecimal.
     */
    private void updatePartyBalance(Object party, BigDecimal amount) {
        if (amount == null) return;

        if (party instanceof Customer customer) {
            BigDecimal current = customer.getBalance() == null ? BigDecimal.ZERO : customer.getBalance();
            customer.setBalance(current.add(amount));
            customerRepository.save(customer);
            log.info("Updated Customer balance. New Balance: {}", customer.getBalance());

        } else if (party instanceof Supplier supplier) {
            BigDecimal current = supplier.getOpeningBalance() == null ? BigDecimal.ZERO : supplier.getOpeningBalance();
            supplier.setOpeningBalance(current.add(amount));
            supplierRepository.save(supplier);
            log.info("Updated Supplier balance. New Balance: {}", supplier.getOpeningBalance());
        }
    }
    public enum PaymentMode {
        IN,
        OUT
    }
    public enum PartyType {
        CUSTOMER,
        SUPPLIER
    }


}
