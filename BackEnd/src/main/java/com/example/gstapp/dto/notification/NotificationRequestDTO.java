package com.example.gstapp.dto.notification;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationRequestDTO {
    private String title;
    private String message;
    private String notificationType;
    private String iconName;
    private String iconColor;
    private Long relatedEntityId;
    private String relatedEntityType;
}

