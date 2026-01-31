package com.example.wallet_service.service;

import com.example.wallet_service.Repository.WalletRepository;
import com.example.wallet_service.Repository.WalletTransactionRepository;
import com.example.wallet_service.config.PayUConfig;
import com.example.wallet_service.dto.PaymentInitResponse;
import com.example.wallet_service.enums.TransactionType;
import com.example.wallet_service.model.Wallet;
import com.example.wallet_service.model.WalletTransaction;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.codec.digest.DigestUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class PayUService {

    private final PayUConfig config;
    private final WalletTransactionRepository transactionRepo;
    private final WalletRepository walletRepo;

    @Transactional
    public PaymentInitResponse initiate(Long userId, BigDecimal amount,
                                        String email, String firstname) {

//        BigDecimal currentBalance = walletRepo.findByUserId(userId)
//                .map(Wallet::getBalance)
//                .orElse(BigDecimal.ZERO);

        BigDecimal currentBalance = walletRepo.findTopByUserIdOrderByCreatedAtDesc(userId)
                .map(Wallet::getBalance)
                .orElse(BigDecimal.ZERO);

        String txnId = UUID.randomUUID().toString().replace("-", "");
        String orderId = "ORD-" + System.currentTimeMillis() + "-" + userId;

        WalletTransaction txn = new WalletTransaction();
        txn.setTxnId(txnId);
        txn.setOrderId(orderId);
        txn.setUserId(userId);
        txn.setType(TransactionType.CREDIT);
        txn.setAmount(amount);
        txn.setOpeningBalance(currentBalance);
        txn.setClosingBalance(currentBalance);
        txn.setStatus("INITIATED");
        txn.setSource("PAYU");
        txn.setGateway("PAYU");
        txn.setRemarks("Wallet topup initiated via PayU");
        transactionRepo.save(txn);

        log.info("Payment initiated: txnId={}, userId={}, amount={}", txnId, userId, amount);

        // Amount as plain integer if whole number
        String amountStr = amount.stripTrailingZeros().toPlainString();

        String hashString =
                config.getKey() + "|" +
                        txnId + "|" +                     // txnid
                        amountStr + "|" +                 // amount: 500
                        "WALLET_TOPUP" + "|" +           // productinfo
                        firstname + "|" +                 // firstname
                        email + "|" +                     // email
                        userId + "||||||||||" +           // udf1 + 10 pipes (for udf2-5 + 6 empty)
                        config.getSalt();                 // SALT

        log.info("Hash String: {}", hashString);
        log.info("Expected format: key|txnid|amount|productinfo|firstname|email|udf1||||||||||SALT");

        String hash = DigestUtils.sha512Hex(hashString);

        log.info("Generated Hash: {}", hash);

        PaymentInitResponse res = new PaymentInitResponse();
        res.setPaymentUrl(config.getPaymentUrl());
        res.setKey(config.getKey());
        res.setTxnId(txnId);
        res.setAmount(amount);
        res.setProductInfo("WALLET_TOPUP");
        res.setFirstname(firstname);
        res.setEmail(email);
        res.setUdf1(userId.toString());
        res.setUdf2("");
        res.setUdf3("");
        res.setUdf4("");
        res.setUdf5("");
        res.setHash(hash);
        res.setSurl(config.getSuccessUrl());
        res.setFurl(config.getFailureUrl());

        return res;
    }
}