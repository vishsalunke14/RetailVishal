package com.example.gstapp.util;

import com.example.gstapp.dto.authentication.*;
import lombok.extern.slf4j.Slf4j;

import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/**
 * Builder pattern for constructing email messages
 * Provides fluent API for email creation
 */
@Slf4j
public class EmailBuilder {
    private String to;
    private String from;
    private String subject;
    private String htmlContent;
    private String textContent;
    private String templateName;
    private Map<String, Object> templateVariables = new HashMap<>();
    private java.util.List<EmailMessage.EmailAttachment> attachments = new java.util.ArrayList<>();

    private EmailBuilder() {
    }

    public static EmailBuilder create() {
        return new EmailBuilder();
    }

    public EmailBuilder to(String to) {
        this.to = to;
        return this;
    }

    public EmailBuilder from(String from) {
        this.from = from;
        return this;
    }

    public EmailBuilder subject(String subject) {
        this.subject = subject;
        return this;
    }

    public EmailBuilder htmlContent(String htmlContent) {
        this.htmlContent = htmlContent;
        return this;
    }

    public EmailBuilder textContent(String textContent) {
        this.textContent = textContent;
        return this;
    }

    public EmailBuilder template(String templateName) {
        this.templateName = templateName;
        return this;
    }

    public EmailBuilder variable(String key, Object value) {
        this.templateVariables.put(key, value);
        return this;
    }

    public EmailBuilder variables(Map<String, Object> variables) {
        this.templateVariables.putAll(variables);
        return this;
    }

    public EmailBuilder attachment(String name, InputStream stream, String mimeType) {
        this.attachments.add(new EmailMessage.EmailAttachment(name, stream, mimeType));
        return this;
    }

    public EmailMessage build() {
        if (to == null || to.isBlank()) {
            throw new IllegalStateException("Email 'to' address is required");
        }
        if (subject == null || subject.isBlank()) {
            throw new IllegalStateException("Email subject is required");
        }

        EmailMessage message = new EmailMessage();
        message.setTo(to);
        message.setFrom(from);
        message.setSubject(subject);
        message.setHtmlContent(htmlContent);
        message.setTextContent(textContent);
        message.setTemplateName(templateName);
        message.setTemplateVariables(templateVariables);
        message.setAttachments(attachments);

        return message;
    }
}


