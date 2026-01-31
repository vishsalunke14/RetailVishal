package com.example.gstapp;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.domain.EntityScan;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cloud.openfeign.EnableFeignClients;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.scheduling.annotation.EnableScheduling;

@EnableCaching
@EnableScheduling
@EnableFeignClients
@EntityScan(basePackages = "com.example.gstapp.model")
@EnableJpaRepositories(basePackages = "com.example.gstapp.repository")
@SpringBootApplication
public class RetailBillingSystemApplication {

	public static void main(String[] args) {
		SpringApplication.run(RetailBillingSystemApplication.class, args);
	}

}