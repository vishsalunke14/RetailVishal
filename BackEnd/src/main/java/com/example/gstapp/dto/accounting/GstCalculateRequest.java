package com.example.gstapp.dto.accounting;

import lombok.Data;
import java.util.List;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.NotEmpty;
import com.example.gstapp.dto.invoice.InvoiceItemDTO;


@Data
public class GstCalculateRequest {

    @NotNull
    private Long userId;

    @NotEmpty
    private List<InvoiceItemDTO> items;

    @NotNull
    private Long customerId;
}
