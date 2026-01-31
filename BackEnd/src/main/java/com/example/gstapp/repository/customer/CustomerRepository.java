package com.example.gstapp.repository.customer;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.gstapp.model.customer.Customer;

public interface CustomerRepository extends JpaRepository<Customer, Long> {

	List<Customer> findByUserId(Long userId);
    Optional<Customer> findByIdAndUserId(Long id, Long userId);
    List<Customer> findByPhoneAndUser_Id(String phone, Long userId);
    Optional<Customer> findByNameAndUserId(String name, Long userId);

    Optional<Customer> findByName(String customerName);

    Optional<Customer> findByPhoneAndUserId(String phone, Long id);

    List<Customer> findByUserIdAndNameContainingIgnoreCase(Long id, String query);
}
