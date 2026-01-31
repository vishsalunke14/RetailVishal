package com.example.gstapp.repository.inventory;

import com.example.gstapp.model.inventory.HsnMaster;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface HsnMasterRepository extends JpaRepository<HsnMaster, Long> {

    /**
     * Find HSN master records by HSN code.
     * Multiple rows can exist for the same HSN (different items).
     */
    List<HsnMaster> findByHsnCode(String hsnCode);

    /**
     * Check if HSN code exists
     */
    boolean existsByHsnCode(String hsnCode);

    /**
     * Find HSN master records by HSN code (case-insensitive).
     * Multiple rows can exist for the same HSN (different items).
     */
    List<HsnMaster> findByHsnCodeIgnoreCase(String hsnCode);
}

