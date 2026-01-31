package com.example.gstapp.dto.inventory;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UnitRequestDTO {

    @NotBlank(message = "Unit name is required")
    private String unitName;

    @NotBlank(message = "Short name is required")
    private String shortName;

    @Positive(message = "Conversion ratio must be positive")
    private Double conversionRatio; // Example: 1 Kilogram = 1000 Gram

}

