package com.example.wallet_service.client;

import com.example.wallet_service.dto.UserDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "RetailBillingSystem", url = "http://localhost:9090")
public interface UserClient {

    @GetMapping("/api/v1/auth/user/id/{id}")
    UserDTO getUserById(@PathVariable("id") Long id);
}
