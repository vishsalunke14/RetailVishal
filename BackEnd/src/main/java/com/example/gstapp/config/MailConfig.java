package com.example.gstapp.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;

import java.util.Properties;

/**
 * Provides a JavaMailSender bean. If SMTP properties are not configured, it still
 * provides a basic JavaMailSenderImpl with defaults so the application can start
 * (useful for development). In production, configure spring.mail.* properties.
 */
@Configuration
public class MailConfig {

    @Value("${spring.mail.host:}")
    private String host;

    @Value("${spring.mail.port:25}")
    private int port;

    @Value("${spring.mail.username:}")
    private String username;

    @Value("${spring.mail.password:}")
    private String password;

    @Value("${spring.mail.properties.mail.smtp.auth:false}")
    private boolean smtpAuth;

    @Value("${spring.mail.properties.mail.smtp.starttls.enable:false}")
    private boolean startTls;

    @Bean
    public JavaMailSender javaMailSender() {
        JavaMailSenderImpl mailSender = new JavaMailSenderImpl();

        if (host == null || host.isBlank()) {
            // No SMTP configured - return a basic no-op mail sender implementation by default
            // Note: JavaMailSenderImpl will still attempt to connect; warn developers to set properties.
            return mailSender;
        }

        mailSender.setHost(host);
        mailSender.setPort(port);
        if (username != null && !username.isBlank()) mailSender.setUsername(username);
        if (password != null && !password.isBlank()) mailSender.setPassword(password);

        Properties props = mailSender.getJavaMailProperties();
        props.put("mail.transport.protocol", "smtp");
        props.put("mail.smtp.auth", String.valueOf(smtpAuth));
        props.put("mail.smtp.starttls.enable", String.valueOf(startTls));
        props.put("mail.debug", "false");

        return mailSender;
    }
}

