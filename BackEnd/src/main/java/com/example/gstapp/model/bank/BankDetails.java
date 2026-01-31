package com.example.gstapp.model.bank;

import lombok.Getter;
import lombok.Setter;
import jakarta.persistence.*;
import java.util.Date;

@Entity
@Table(name = "bank_details")
@Getter
@Setter
public class BankDetails {

	    @Id
	    @GeneratedValue(strategy = GenerationType.IDENTITY)
	    private Long id;

	    @ManyToOne
	    @JoinColumn(name="bank_id", nullable=false)
	    private Bank bank;

	    @Column(name="account_no", nullable=false, length=50)
	    private String accountNo;

	    @Column(name="account_holder", nullable=false, length=100)
	    private String accountHolder;

	    @Column(name="ifsc_code", length=20)
	    private String ifscCode;

	    @Column(name="branch_name", length=100)
	    private String branchName;

	    @Column(name="qr_code", columnDefinition="TEXT")
	    private String qrCode;

	    @Column(name="created_at")
	    private Date createdAt = new Date();

	    @Column(name="updated_at")
	    private Date updatedAt = new Date();


}
