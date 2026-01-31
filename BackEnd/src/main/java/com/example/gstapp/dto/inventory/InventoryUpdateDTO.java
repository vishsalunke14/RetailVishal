package com.example.gstapp.dto.inventory;

import lombok.Data;
import com.example.gstapp.model.authentication.User;

@Data
public class InventoryUpdateDTO {

	    private Long itemId;   // Which item to update
	    private Integer quantity;  // How much to add/reduce
	    private User user;   // Merchant/User context
	    private boolean isSale; // true = reduce stock, false = add stock
	    private Long userId;

	    public InventoryUpdateDTO() {}

	    public InventoryUpdateDTO(Long itemId, Integer quantity, User user, boolean isSale) {
	        this.itemId = itemId;
	        this.quantity = quantity;
	        this.user = user;
	        this.isSale = isSale;
	    }

 // <-- add this

	    public boolean isSale() { return isSale; }
	    public void setIsSale(boolean isSale) { this.isSale = isSale; }

}
