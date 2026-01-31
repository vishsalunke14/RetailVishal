package com.example.gstapp;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.TestPropertySource;

@SpringBootTest
@TestPropertySource(properties = {
    "spring.datasource.url=jdbc:h2:mem:RetailBilling",
    "spring.datasource.driver-class-name=org.h2.Driver",
    "spring.datasource.username=postgres",
    "spring.datasource.password=root",
    "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
    "spring.jpa.hibernate.ddl-auto=create-drop",
    "spring.flyway.enabled=false",
    "spring.mail.host=localhost"
})
class RetailBillingSystemApplicationTests {

	@Test
	void contextLoads() {
	}

}