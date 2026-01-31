package com.example.gstapp.model.bank;

import lombok.Getter;
import lombok.Setter;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Date;
import java.util.List;

@Entity
@Table(name = "banks")
@Getter
@Setter
public class Bank {

	    @Id
	    @GeneratedValue(strategy = GenerationType.IDENTITY)
	    private Long id;

	    @Column(name="bank_name", nullable=false, length=100)
	    private String bankName;

	    @Column(name="opening_balance", precision=15, scale=2)
	    private BigDecimal openingBalance = BigDecimal.ZERO;

	    @Column(name="opening_date")
	    private LocalDate openingDate = LocalDate.now();

	    @Column(name="created_at")
	    private Date createdAt = new Date();

	    @Column(name="updated_at")
	    private Date updatedAt = new Date();

	    @OneToMany(mappedBy = "bank", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<BankDetails> bankDetails;


}
