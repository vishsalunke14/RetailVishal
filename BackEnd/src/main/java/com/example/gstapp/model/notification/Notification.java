package com.example.gstapp.model.notification;

import com.example.gstapp.model.authentication.User;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;

@Entity
@Table(name = "notifications")
@Getter
@Setter
@EntityListeners(AuditingEntityListener.class)
@NoArgsConstructor
@AllArgsConstructor
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, length = 500)
    private String message;

    @Column(name = "notification_type", length = 50)
    private String notificationType; // e.g., "sale", "stock_alert", "payment", "report", "feature"

    @Column(name = "icon_name", length = 50)
    private String iconName; // Ionicons icon name

    @Column(name = "icon_color", length = 20)
    private String iconColor; // Hex color code

    @Column(nullable = false)
    private Boolean read = false;

    @Column(name = "related_entity_id")
    private Long relatedEntityId; // ID of related entity (e.g., invoice ID, item ID)

    @Column(name = "related_entity_type", length = 50)
    private String relatedEntityType; // Type of related entity (e.g., "invoice", "item")

    @CreatedDate
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "read_at")
    private LocalDateTime readAt;
}

