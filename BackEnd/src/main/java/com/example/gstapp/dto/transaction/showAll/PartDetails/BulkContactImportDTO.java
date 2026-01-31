package com.example.gstapp.dto.transaction.showAll.PartDetails;

import jakarta.validation.constraints.NotEmpty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BulkContactImportDTO {
    @NotEmpty(message = "Contacts list cannot be empty")
    private List<ContactImportDTO> contacts;
}
