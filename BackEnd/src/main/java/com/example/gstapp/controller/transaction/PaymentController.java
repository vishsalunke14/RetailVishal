package com.example.gstapp.controller.transaction;

import com.example.gstapp.dto.transaction.PaymentDTO;
import com.example.gstapp.service.transaction.PaymentService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    @PostMapping("/{type}")
    public Map<String, Object> createNewPayment(@PathVariable String type, @RequestBody PaymentDTO paymentDTO) {
        return paymentService.createNewPayment(paymentDTO, type);
    }

}
