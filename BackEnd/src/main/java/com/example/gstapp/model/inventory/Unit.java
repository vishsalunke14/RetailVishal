package com.example.gstapp.model.inventory;

import lombok.*;
import jakarta.persistence.*;

@Entity
@Table(name = "units")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Unit {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "unit_name", nullable = false)
    private String unitName;

    @Column(name = "short_name", nullable = false)
    private String shortName;

    @Column(name = "conversion_ratio")
    private Double conversionRatio; // Example: 1 Kilogram = 1000 Gram

}
