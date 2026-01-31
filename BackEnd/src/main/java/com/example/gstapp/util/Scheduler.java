package com.example.gstapp.util;

import com.example.gstapp.model.authentication.User;
import com.example.gstapp.repository.authentication.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class Scheduler {

    private final UserRepository userRepository;

    @Scheduled(cron = "0 0/5 * * * *", zone = "Asia/Kolkata")
    public void deleteUnverifiedUsers() {
        LocalDateTime fiveMinutesAgo = LocalDateTime.now().minusMinutes(5);
        log.debug("Deleting unverified users from database...");
        List<User> users = userRepository.findAllByIsVerifiedAndCreatedAtBefore(false, fiveMinutesAgo);
        userRepository.deleteAll(users);
        log.debug("Deleted unverified users from database...");
    }

}
