package com.example.gstapp.dto.transaction;

import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.databind.DeserializationContext;
import com.fasterxml.jackson.databind.JsonDeserializer;

import java.io.IOException;
import java.util.Base64;

public class Base64ByteArrayDeserializer extends JsonDeserializer<byte[]> {

    @Override
    public byte[] deserialize(JsonParser p, DeserializationContext ctxt) throws IOException {
        String value = p.getValueAsString();
        if (value == null || value.trim().isEmpty()) {
            return null;
        }
        try {
            // Remove data URI prefix if present (e.g., "data:image/jpeg;base64,")
            String base64Data = value;
            if (value.contains(",")) {
                base64Data = value.substring(value.indexOf(",") + 1);
            }
            return Base64.getDecoder().decode(base64Data);
        } catch (IllegalArgumentException e) {
            // Invalid Base64 string, return null
            return null;
        }
    }
}

