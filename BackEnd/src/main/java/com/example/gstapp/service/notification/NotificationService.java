package com.example.gstapp.service.notification;

import com.example.gstapp.dto.notification.NotificationDTO;
import com.example.gstapp.dto.notification.NotificationRequestDTO;
import com.example.gstapp.model.authentication.User;
import com.example.gstapp.model.notification.Notification;
import com.example.gstapp.repository.authentication.UserRepository;
import com.example.gstapp.repository.notification.NotificationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    /**
     * Create a new notification for a user
     */
    @Transactional
    public NotificationDTO createNotification(Long userId, NotificationRequestDTO request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + userId));

        Notification notification = new Notification();
        notification.setUser(user);
        notification.setTitle(request.getTitle());
        notification.setMessage(request.getMessage());
        notification.setNotificationType(request.getNotificationType());
        notification.setIconName(request.getIconName() != null ? request.getIconName() : "notifications");
        notification.setIconColor(request.getIconColor() != null ? request.getIconColor() : "#c6040a");
        notification.setRead(false);
        notification.setRelatedEntityId(request.getRelatedEntityId());
        notification.setRelatedEntityType(request.getRelatedEntityType());

        Notification saved = notificationRepository.save(notification);
        log.info("Notification created: id={}, userId={}, title={}", saved.getId(), userId, saved.getTitle());

        return toDTO(saved);
    }

    /**
     * Get all notifications for a user
     */
    @Transactional(readOnly = true)
    public List<NotificationDTO> getNotifications(Long userId) {
        List<Notification> notifications = notificationRepository.findByUser_IdOrderByCreatedAtDesc(userId);
        return notifications.stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    /**
     * Get notifications with pagination
     */
    @Transactional(readOnly = true)
    public Page<NotificationDTO> getNotifications(Long userId, Pageable pageable) {
        Page<Notification> notifications = notificationRepository.findByUser_IdOrderByCreatedAtDesc(userId, pageable);
        return notifications.map(this::toDTO);
    }

    /**
     * Get unread notifications count
     */
    @Transactional(readOnly = true)
    public long getUnreadCount(Long userId) {
        return notificationRepository.countByUser_IdAndReadFalse(userId);
    }

    /**
     * Mark notification as read
     */
    @Transactional
    public NotificationDTO markAsRead(Long notificationId, Long userId) {
        Notification notification = notificationRepository.findByIdAndUser_Id(notificationId, userId)
                .orElseThrow(() -> new RuntimeException("Notification not found"));

        if (!notification.getRead()) {
            notification.setRead(true);
            notification.setReadAt(LocalDateTime.now());
            notification = notificationRepository.save(notification);
            log.info("Notification marked as read: id={}, userId={}", notificationId, userId);
        }

        return toDTO(notification);
    }

    /**
     * Mark all notifications as read for a user
     */
    @Transactional
    public void markAllAsRead(Long userId) {
        int updated = notificationRepository.markAllAsRead(userId, LocalDateTime.now());
        log.info("Marked {} notifications as read for user: {}", updated, userId);
    }

    /**
     * Delete a notification
     */
    @Transactional
    public void deleteNotification(Long notificationId, Long userId) {
        Notification notification = notificationRepository.findByIdAndUser_Id(notificationId, userId)
                .orElseThrow(() -> new RuntimeException("Notification not found"));
        notificationRepository.delete(notification);
        log.info("Notification deleted: id={}, userId={}", notificationId, userId);
    }

    /**
     * Convert Notification entity to DTO
     */
    private NotificationDTO toDTO(Notification notification) {
        String timeAgo = formatTimeAgo(notification.getCreatedAt());
        
        return NotificationDTO.builder()
                .id(notification.getId())
                .userId(notification.getUser().getId())
                .title(notification.getTitle())
                .message(notification.getMessage())
                .notificationType(notification.getNotificationType())
                .iconName(notification.getIconName())
                .iconColor(notification.getIconColor())
                .read(notification.getRead())
                .relatedEntityId(notification.getRelatedEntityId())
                .relatedEntityType(notification.getRelatedEntityType())
                .createdAt(notification.getCreatedAt())
                .readAt(notification.getReadAt())
                .timeAgo(timeAgo)
                .build();
    }

    /**
     * Format time ago string (e.g., "10m ago", "1h ago", "2d ago")
     */
    private String formatTimeAgo(LocalDateTime dateTime) {
        if (dateTime == null) {
            return "Just now";
        }

        Duration duration = Duration.between(dateTime, LocalDateTime.now());
        long minutes = duration.toMinutes();
        long hours = duration.toHours();
        long days = duration.toDays();

        if (minutes < 1) {
            return "Just now";
        } else if (minutes < 60) {
            return minutes + "m ago";
        } else if (hours < 24) {
            return hours + "h ago";
        } else if (days < 7) {
            return days + "d ago";
        } else {
            long weeks = days / 7;
            if (weeks < 4) {
                return weeks + "w ago";
            } else {
                long months = days / 30;
                return months + "mo ago";
            }
        }
    }
}

