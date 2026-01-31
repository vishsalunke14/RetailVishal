package com.example.gstapp.config;

import org.modelmapper.AbstractConverter;
import org.modelmapper.ModelMapper;
import org.modelmapper.convention.MatchingStrategies;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

/**
 * Configuration for ModelMapper bean.
 * 
 * <p>ModelMapper is used for automatic mapping between entities and DTOs,
 * reducing boilerplate code and improving maintainability.</p>
 */
@Configuration
public class ModelMapperConfig {

    @Bean
    public ModelMapper modelMapper() {
        ModelMapper mapper = new ModelMapper();

        // Use strict matching strategy to avoid unexpected mappings
        mapper.getConfiguration()
                .setMatchingStrategy(MatchingStrategies.STRICT)
                .setSkipNullEnabled(true); // Skip null values when mapping

        // Custom BigDecimal Converter (for safety)
        mapper.addConverter(new AbstractConverter<Double, BigDecimal>() {
            protected BigDecimal convert(Double source) {
                return source == null ? null : BigDecimal.valueOf(source);
            }
        });

        // Converter: String -> LocalDate (e.g. "2023-10-25" -> LocalDate object)
        mapper.addConverter(new AbstractConverter<String, LocalDate>() {
            @Override
            protected LocalDate convert(String source) {
                if (source == null || source.isBlank()) {
                    return null;
                }
                // You can change ISO_LOCAL_DATE to a custom formatter if needed
                return LocalDate.parse(source, DateTimeFormatter.ISO_LOCAL_DATE);
            }
        });

        // Converter: LocalDate -> String (e.g. LocalDate object -> "2023-10-25")
        mapper.addConverter(new AbstractConverter<LocalDate, String>() {
            @Override
            protected String convert(LocalDate source) {
                if (source == null) {
                    return null;
                }
                return source.format(DateTimeFormatter.ISO_LOCAL_DATE);
            }
        });

        return mapper;
    }
}

