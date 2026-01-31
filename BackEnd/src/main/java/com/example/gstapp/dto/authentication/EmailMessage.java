package com.example.gstapp.dto.authentication;

import lombok.Data;
import java.io.InputStream;
import java.util.List;
import java.util.Map;

@Data
public class EmailMessage {
    private String to;
    private String from;
    private String subject;
    private String textContent;
    private String htmlContent;
    private String templateName;
    private Map<String, Object> templateVariables;
    private List<EmailAttachment> attachments;

    @Data
    public static class EmailAttachment {
        private String name;
        private InputStream stream;
        private String mimeType;

        public EmailAttachment(String name, InputStream stream, String mimeType) {
            this.name = name;
            this.stream = stream;
            this.mimeType = mimeType;
        }
    }
}