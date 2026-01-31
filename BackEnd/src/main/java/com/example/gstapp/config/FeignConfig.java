package com.example.gstapp.config;

import feign.RequestInterceptor;
import feign.codec.Decoder;
import feign.codec.Encoder;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.ObjectFactory;
import org.springframework.boot.autoconfigure.http.HttpMessageConverters;
import org.springframework.cloud.openfeign.support.SpringDecoder;
import org.springframework.cloud.openfeign.support.SpringEncoder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.converter.json.MappingJackson2HttpMessageConverter;

@Configuration
@RequiredArgsConstructor
public class FeignConfig {

    private final FeignAuthInterceptor feignAuthInterceptor;

    @Bean
    public Decoder feignDecoder() {
        ObjectFactory<HttpMessageConverters> messageConverters = () -> {
            HttpMessageConverters converters = new HttpMessageConverters(new MappingJackson2HttpMessageConverter());
            return converters;
        };
        return new SpringDecoder(messageConverters);
    }

    @Bean
    public Encoder feignEncoder() {
        ObjectFactory<HttpMessageConverters> messageConverters = () -> {
            HttpMessageConverters converters = new HttpMessageConverters(new MappingJackson2HttpMessageConverter());
            return converters;
        };
        return new SpringEncoder(messageConverters);
    }

    @Bean
    public RequestInterceptor requestInterceptor() {
        return feignAuthInterceptor;
    }
}