package com.example.gstapp.service.inventory;

import com.example.gstapp.dto.inventory.HsnMasterDTO;
import com.example.gstapp.model.inventory.HsnMaster;
import com.example.gstapp.repository.inventory.HsnMasterRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class HsnMasterService {

    private final HsnMasterRepository hsnMasterRepository;

    /**
     * Get HSN master by HSN code
     * Returns Optional.empty() if not found.
     * If multiple rows exist for the same HSN, the first one is used
     * (tax rate should be identical for all rows with a given HSN).
     */
    public Optional<HsnMasterDTO> getByHsnCode(String hsnCode) {
        if (hsnCode == null || hsnCode.trim().isEmpty()) {
            return Optional.empty();
        }

        List<HsnMaster> list = hsnMasterRepository.findByHsnCodeIgnoreCase(hsnCode.trim());
        if (list == null || list.isEmpty()) {
            return Optional.empty();
        }

        if (list.size() > 1) {
            log.debug("Multiple HSN master rows found for code {} ({} rows). Using first one for tax lookup.",
                    hsnCode, list.size());
        }

        return Optional.of(mapToDTO(list.get(0)));
    }

    /**
     * Get tax rate by HSN code
     * Returns null if HSN code not found
     */
    public BigDecimal getTaxRateByHsnCode(String hsnCode) {
        return getByHsnCode(hsnCode)
                .map(HsnMasterDTO::getTaxRate)
                .orElse(null);
    }

    /**
     * Get all HSN master records
     */
    public List<HsnMasterDTO> getAll() {
        return hsnMasterRepository.findAll().stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    /**
     * Create or update HSN master record
     */
    @Transactional
    public HsnMasterDTO save(HsnMasterDTO dto) {
        HsnMaster hsnMaster = new HsnMaster();
        hsnMaster.setItemCode(dto.getItemCode());
        hsnMaster.setItemName(dto.getItemName());
        hsnMaster.setItemType(dto.getItemType());
        hsnMaster.setHsnCode(dto.getHsnCode());
        hsnMaster.setTaxRate(dto.getTaxRate());

        hsnMaster = hsnMasterRepository.save(hsnMaster);
        return mapToDTO(hsnMaster);
    }

    /**
     * Bulk save HSN master records
     */
    @Transactional
    public List<HsnMasterDTO> saveAll(List<HsnMasterDTO> dtos) {
        return dtos.stream()
                .map(this::save)
                .collect(Collectors.toList());
    }

    /**
     * Delete HSN master by ID
     */
    @Transactional
    public void delete(Long id) {
        hsnMasterRepository.deleteById(id);
    }

    /**
     * Check if HSN code exists
     */
    public boolean existsByHsnCode(String hsnCode) {
        if (hsnCode == null || hsnCode.trim().isEmpty()) {
            return false;
        }
        return hsnMasterRepository.existsByHsnCode(hsnCode.trim());
    }

    /**
     * Map entity to DTO
     */
    private HsnMasterDTO mapToDTO(HsnMaster hsnMaster) {
        return HsnMasterDTO.builder()
                .id(hsnMaster.getId())
                .itemCode(hsnMaster.getItemCode())
                .itemName(hsnMaster.getItemName())
                .itemType(hsnMaster.getItemType())
                .hsnCode(hsnMaster.getHsnCode())
                .taxRate(hsnMaster.getTaxRate())
                .createdDate(hsnMaster.getCreatedDate())
                .lastUpdated(hsnMaster.getLastUpdated())
                .build();
    }
}

