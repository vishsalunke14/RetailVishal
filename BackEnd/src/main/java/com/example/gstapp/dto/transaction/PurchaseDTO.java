package com.example.gstapp.dto.transaction;
import lombok.Data;
import java.time.LocalDate;
import java.util.List;

@Data
public class PurchaseDTO {
    private String billNo;
    private LocalDate purchaseDate;

    // Customer info (will check if exists or create new)
    private SupplierInfoDTO supplier;

//    private CustomerInfoDTO customer;
    // List of item IDs or new items
    private List<ItemInfoDTO> items;
}