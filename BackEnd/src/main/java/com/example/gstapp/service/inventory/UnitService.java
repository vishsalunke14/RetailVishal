package com.example.gstapp.service.inventory;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.gstapp.dto.inventory.*;
import com.example.gstapp.model.inventory.Unit;
import com.example.gstapp.repository.inventory.UnitRepository;

@Service
@RequiredArgsConstructor
public class UnitService {

    private final UnitRepository unitRepository;

    // ✅ Get all units
    public List<UnitResponseDTO> getAllUnits() {
        return unitRepository.findAll().stream()
                .map(this::mapToUnitResponseDTO)
                .collect(Collectors.toList());
    }

    // ✅ Get unit by ID
    public Optional<UnitResponseDTO> getUnitById(Long id) {
        return unitRepository.findById(id)
                .map(this::mapToUnitResponseDTO);
    }

    // ✅ Create new unit with duplicate check
    @Transactional
    public UnitResponseDTO saveUnit(UnitRequestDTO requestDTO) {
        boolean exists = unitRepository.existsByUnitNameAndShortName(
                requestDTO.getUnitName(),
                requestDTO.getShortName()
        );

        if (exists) {
            throw new RuntimeException("Unit combination already exists: "
                    + requestDTO.getUnitName() + " - " + requestDTO.getShortName());
        }

        Unit unit = Unit.builder()
                .unitName(requestDTO.getUnitName())
                .shortName(requestDTO.getShortName())
                .conversionRatio(requestDTO.getConversionRatio())
                .build();

        Unit saved = unitRepository.save(unit);
        return mapToUnitResponseDTO(saved);
    }

    // ✅ Update existing unit safely
    @Transactional
    public UnitResponseDTO updateUnit(Long id, UnitRequestDTO requestDTO) {
        Unit existingUnit = unitRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Unit not found with id: " + id));
        
        existingUnit.setUnitName(requestDTO.getUnitName());
        existingUnit.setShortName(requestDTO.getShortName());
        existingUnit.setConversionRatio(requestDTO.getConversionRatio());
        
        Unit updated = unitRepository.save(existingUnit);
        return mapToUnitResponseDTO(updated);
    }

    // ✅ Delete unit
    @Transactional
    public void deleteUnit(Long id) {
        if (!unitRepository.existsById(id)) {
            throw new RuntimeException("Unit not found with id: " + id);
        }
        unitRepository.deleteById(id);
    }

    // ✅ Optional: find by primary unit name
    public List<UnitResponseDTO> getUnitsByUnitName(String unitName) {
        return unitRepository.findByUnitNameIgnoreCase(unitName).stream()
                .map(this::mapToUnitResponseDTO)
                .collect(Collectors.toList());
    }

    // ✅ Optional: find by secondary unit name
    public List<UnitResponseDTO> getUnitsByShortName(String shortName) {
        return unitRepository.findByShortNameIgnoreCase(shortName).stream()
                .map(this::mapToUnitResponseDTO)
                .collect(Collectors.toList());
    }

    private UnitResponseDTO mapToUnitResponseDTO(Unit unit) {
        return UnitResponseDTO.builder()
                .id(unit.getId())
                .unitName(unit.getUnitName())
                .shortName(unit.getShortName())
                .conversionRatio(unit.getConversionRatio())
                .build();
    }
}
