package com.example.gstapp.config;

import org.apache.catalina.connector.Connector;
import org.apache.tomcat.util.descriptor.web.SecurityCollection;
import org.apache.tomcat.util.descriptor.web.SecurityConstraint;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.embedded.tomcat.TomcatServletWebServerFactory;
import org.springframework.boot.web.servlet.server.ServletWebServerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

/**
 * HTTPS Configuration for HTTP to HTTPS redirect
 * This configuration enables HTTP connector on port 8080 that redirects to HTTPS on port 8443
 * Only active when SSL is enabled in production profile
 */
@Configuration
@Profile("prod")
public class HttpsConfig {

    @Value("${server.http.port:8080}")
    private int httpPort;

    @Value("${server.port:8443}")
    private int httpsPort;

    @Value("${server.ssl.enabled:false}")
    private boolean sslEnabled;

    /**
     * Configure Tomcat to support both HTTP and HTTPS connectors
     * HTTP requests will be redirected to HTTPS when SSL is enabled
     */
    @Bean
    public ServletWebServerFactory servletContainer() {
        TomcatServletWebServerFactory tomcat = new TomcatServletWebServerFactory() {
            @Override
            protected void postProcessContext(org.apache.catalina.Context context) {
                SecurityConstraint securityConstraint = new SecurityConstraint();
                securityConstraint.setUserConstraint("CONFIDENTIAL");
                SecurityCollection collection = new SecurityCollection();
                collection.addPattern("/*");
                securityConstraint.addCollection(collection);
                context.addConstraint(securityConstraint);
            }
        };
        
        // Add HTTP connector for redirect to HTTPS (only if SSL is enabled)
        if (sslEnabled) {
            tomcat.addAdditionalTomcatConnectors(redirectConnector());
        }
        
        return tomcat;
    }

    /**
     * Create HTTP connector that redirects to HTTPS
     */
    private Connector redirectConnector() {
        Connector connector = new Connector(TomcatServletWebServerFactory.DEFAULT_PROTOCOL);
        connector.setScheme("http");
        connector.setPort(httpPort);
        connector.setSecure(false);
        connector.setRedirectPort(httpsPort);
        return connector;
    }
}

