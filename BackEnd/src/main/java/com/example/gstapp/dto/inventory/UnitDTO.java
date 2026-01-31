package com.example.gstapp.dto.inventory;

import lombok.Data;

@Data
public class UnitDTO {

    private Long id;
    private String primaryUnit;
    private String secondaryUnit;
    private Double conversionRatio; // Example: 1 Primary = 1000 Secondary

    // ✅ Constructors
    public UnitDTO() {}

    public UnitDTO(Long id, String primaryUnit, String secondaryUnit, Double conversionRatio) {
        this.id = id;
        this.primaryUnit = primaryUnit;
        this.secondaryUnit = secondaryUnit;
        this.conversionRatio = conversionRatio;
    }


}
