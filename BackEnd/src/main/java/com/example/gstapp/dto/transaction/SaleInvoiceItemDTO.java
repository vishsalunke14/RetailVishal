package com.example.gstapp.dto.transaction;

import lombok.Data;
import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import com.fasterxml.jackson.databind.annotation.JsonSerialize;
import java.math.BigDecimal;

@Data
public class SaleInvoiceItemDTO {

    private Long id;
    private String itemName;
    private BigDecimal quantity;
    private BigDecimal returnedQuantity; // How much has been returned
    private String unit;
    private BigDecimal rate;
    private Boolean taxIncluded;
    private BigDecimal amount;
    private String description;

    @JsonDeserialize(using = Base64ByteArrayDeserializer.class)
    @JsonSerialize(using = Base64ByteArraySerializer.class)
    private byte[] image; // Image for item

    @JsonDeserialize(using = Base64ByteArrayDeserializer.class)
    @JsonSerialize(using = Base64ByteArraySerializer.class)
    private byte[] document; // Document > 5MB for item

}

