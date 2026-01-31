package com.example.gstapp.repository.bank;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.gstapp.model.bank.Tax;

public interface TaxRepository extends JpaRepository<Tax, Long> {

    List<Tax> findByUserId(Long userId);
}
