package com.example.gstapp.controller.inventory;

import com.example.gstapp.dto.inventory.UnitRequestDTO;
import com.example.gstapp.dto.inventory.UnitResponseDTO;
import com.example.gstapp.service.inventory.UnitService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/units")
public class UnitController {

    private final UnitService unitService;

    // ✅ Get all units GET http://localhost:8080/api/units
    @GetMapping
    public List<UnitResponseDTO> getAllUnits() {
        log.info("GET /api/units - Fetching all units");
        List<UnitResponseDTO> units = unitService.getAllUnits();
        log.debug("Found {} units", units.size());
        return units;
    }

    // ✅ Get unit by ID GET http://localhost:8080/api/units/{id}
    @GetMapping("/{id}")
    public ResponseEntity<UnitResponseDTO> getUnitById(@PathVariable Long id) {
        log.info("GET /api/units/{} - Fetching unit by ID", id);
        return unitService.getUnitById(id)
                .map(unit -> {
                    log.debug("Unit found: {}", unit.getUnitName());
                    return ResponseEntity.ok(unit);
                })
                .orElseGet(() -> {
                    log.warn("Unit not found with ID: {}", id);
                    return ResponseEntity.notFound().build();
                });
    }

    // ✅ Create new unit POST http://localhost:8080/api/units
    @PostMapping
    public ResponseEntity<UnitResponseDTO> createUnit(@Valid @RequestBody UnitRequestDTO requestDTO) {
        log.info("POST /api/units - Creating new unit: {}", requestDTO.getUnitName());
        try {
            UnitResponseDTO savedUnit = unitService.saveUnit(requestDTO);
            log.info("Unit created successfully with ID: {}", savedUnit.getId());
            return ResponseEntity.ok(savedUnit);
        } catch (RuntimeException e) {
            log.error("Error creating unit: {}", e.getMessage(), e);
            return ResponseEntity.badRequest().build();
        }
    }

    // ✅ Update unit by ID PUT http://localhost:8080/api/units/{id}
    @PutMapping("/{id}")
    public ResponseEntity<UnitResponseDTO> updateUnit(@PathVariable Long id, @Valid @RequestBody UnitRequestDTO requestDTO) {
        log.info("PUT /api/units/{} - Updating unit", id);
        try {
            UnitResponseDTO updated = unitService.updateUnit(id, requestDTO);
            log.info("Unit updated successfully with ID: {}", updated.getId());
            return ResponseEntity.ok(updated);
        } catch (RuntimeException e) {
            log.error("Error updating unit with ID {}: {}", id, e.getMessage(), e);
            return ResponseEntity.badRequest().build();
        }
    }

    // ✅ Delete unit DELETE http://localhost:8080/api/units/{id}
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteUnit(@PathVariable Long id) {
        log.info("DELETE /api/units/{} - Deleting unit", id);
        try {
            unitService.deleteUnit(id);
            log.info("Unit deleted successfully with ID: {}", id);
            return ResponseEntity.noContent().build();
        } catch (RuntimeException e) {
            log.error("Error deleting unit with ID {}: {}", id, e.getMessage(), e);
            return ResponseEntity.badRequest().build();
        }
    }

    // ✅ Optional: search by primary unit GET http://localhost:8080/api/units/search/primary/{name}
    @GetMapping("/search/primary/{name}")
    public List<UnitResponseDTO> searchByPrimary(@PathVariable String name) {
        return unitService.getUnitsByUnitName(name);
    }

    // ✅ Optional: search by secondary unit GET http://localhost:8080/api/units/search/secondary/{name}
    @GetMapping("/search/secondary/{name}")
    public List<UnitResponseDTO> searchBySecondary(@PathVariable String name) {
        return unitService.getUnitsByShortName(name);
    }
}
