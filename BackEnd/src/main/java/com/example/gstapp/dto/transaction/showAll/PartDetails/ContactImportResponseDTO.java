package com.example.gstapp.dto.transaction.showAll.PartDetails;


import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ContactImportResponseDTO {
    private int totalContacts;
    private int successfulImports;
    private int failedImports;
    private List<String> errors;
    private List<Long> importedSupplierIds;
}
