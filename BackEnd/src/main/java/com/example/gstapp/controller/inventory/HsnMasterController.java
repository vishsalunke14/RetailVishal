package com.example.gstapp.controller.inventory;

import com.example.gstapp.dto.inventory.HsnMasterDTO;
import com.example.gstapp.service.inventory.HsnMasterService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/hsn-master")
@RequiredArgsConstructor
public class HsnMasterController {

    private final HsnMasterService hsnMasterService;

    /**
     * Get all HSN master records
     */
    @GetMapping
    public ResponseEntity<List<HsnMasterDTO>> getAll() {
        return ResponseEntity.ok(hsnMasterService.getAll());
    }

    /**
     * Get HSN master by HSN code
     */
    @GetMapping("/by-code/{hsnCode}")
    public ResponseEntity<HsnMasterDTO> getByHsnCode(@PathVariable String hsnCode) {
        Optional<HsnMasterDTO> dto = hsnMasterService.getByHsnCode(hsnCode);
        return dto.map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * Get tax rate by HSN code
     */
    @GetMapping("/tax-rate/{hsnCode}")
    public ResponseEntity<BigDecimal> getTaxRateByHsnCode(@PathVariable String hsnCode) {
        BigDecimal taxRate = hsnMasterService.getTaxRateByHsnCode(hsnCode);
        if (taxRate != null) {
            return ResponseEntity.ok(taxRate);
        }
        return ResponseEntity.notFound().build();
    }

    /**
     * Create or update HSN master record
     */
    @PostMapping
    public ResponseEntity<HsnMasterDTO> save(@RequestBody HsnMasterDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(hsnMasterService.save(dto));
    }

    /**
     * Bulk save HSN master records
     */
    @PostMapping("/bulk")
    public ResponseEntity<List<HsnMasterDTO>> saveAll(@RequestBody List<HsnMasterDTO> dtos) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(hsnMasterService.saveAll(dtos));
    }

    /**
     * Delete HSN master by ID
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        hsnMasterService.delete(id);
        return ResponseEntity.noContent().build();
    }

    /**
     * Check if HSN code exists
     */
    @GetMapping("/exists/{hsnCode}")
    public ResponseEntity<Boolean> exists(@PathVariable String hsnCode) {
        return ResponseEntity.ok(hsnMasterService.existsByHsnCode(hsnCode));
    }
}

