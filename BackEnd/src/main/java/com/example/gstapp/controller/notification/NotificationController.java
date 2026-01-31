package com.example.gstapp.controller.notification;

import com.example.gstapp.dto.notification.NotificationDTO;
import com.example.gstapp.dto.notification.NotificationRequestDTO;
import com.example.gstapp.service.authentication.SecurityService;
import com.example.gstapp.service.notification.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/notifications")
public class NotificationController {

    private final NotificationService notificationService;
    private final SecurityService securityService;

    /**
     * GET /api/v1/notifications
     * Get all notifications for the authenticated user
     */
    @GetMapping
    public ResponseEntity<List<NotificationDTO>> getNotifications(
            @RequestParam(required = false, defaultValue = "0") int page,
            @RequestParam(required = false, defaultValue = "50") int size) {
        Long userId = securityService.getCurrentUserId();
        log.info("GET /api/v1/notifications - Fetching notifications for user: {}", userId);

        if (page == 0 && size >= 1000) {
            // Return all notifications without pagination
            List<NotificationDTO> notifications = notificationService.getNotifications(userId);
            return ResponseEntity.ok(notifications);
        } else {
            // Return paginated notifications
            Pageable pageable = PageRequest.of(page, size);
            Page<NotificationDTO> notifications = notificationService.getNotifications(userId, pageable);
            return ResponseEntity.ok(notifications.getContent());
        }
    }

    /**
     * GET /api/v1/notifications/unread-count
     * Get unread notifications count
     */
    @GetMapping("/unread-count")
    public ResponseEntity<Long> getUnreadCount() {
        Long userId = securityService.getCurrentUserId();
        log.info("GET /api/v1/notifications/unread-count - Fetching unread count for user: {}", userId);
        long count = notificationService.getUnreadCount(userId);
        return ResponseEntity.ok(count);
    }

    /**
     * POST /api/v1/notifications
     * Create a new notification (for testing or admin use)
     */
    @PostMapping
    public ResponseEntity<NotificationDTO> createNotification(@RequestBody NotificationRequestDTO request) {
        Long userId = securityService.getCurrentUserId();
        log.info("POST /api/v1/notifications - Creating notification for user: {}", userId);
        NotificationDTO notification = notificationService.createNotification(userId, request);
        return ResponseEntity.ok(notification);
    }

    /**
     * PUT /api/v1/notifications/{id}/read
     * Mark a notification as read
     */
    @PutMapping("/{id}/read")
    public ResponseEntity<NotificationDTO> markAsRead(@PathVariable Long id) {
        Long userId = securityService.getCurrentUserId();
        log.info("PUT /api/v1/notifications/{}/read - Marking notification as read for user: {}", id, userId);
        NotificationDTO notification = notificationService.markAsRead(id, userId);
        return ResponseEntity.ok(notification);
    }

    /**
     * PUT /api/v1/notifications/mark-all-read
     * Mark all notifications as read for the authenticated user
     */
    @PutMapping("/mark-all-read")
    public ResponseEntity<Void> markAllAsRead() {
        Long userId = securityService.getCurrentUserId();
        log.info("PUT /api/v1/notifications/mark-all-read - Marking all notifications as read for user: {}", userId);
        notificationService.markAllAsRead(userId);
        return ResponseEntity.ok().build();
    }

    /**
     * DELETE /api/v1/notifications/{id}
     * Delete a notification
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteNotification(@PathVariable Long id) {
        Long userId = securityService.getCurrentUserId();
        log.info("DELETE /api/v1/notifications/{} - Deleting notification for user: {}", id, userId);
        notificationService.deleteNotification(id, userId);
        return ResponseEntity.ok().build();
    }
}

