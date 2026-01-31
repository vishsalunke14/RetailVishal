package com.example.gstapp.controller.transaction.showAll;

import com.example.gstapp.dto.transaction.showAll.AllTransactionsDto;
import com.example.gstapp.dto.transaction.showAll.DayBookDto;
import com.example.gstapp.service.transaction.showAll.ShowAllService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/home-page-show-all")
public class ShowAllController {

    private final ShowAllService showAllService;

    @GetMapping("/day-book/{date}")
    public ResponseEntity<DayBookDto> getDaybookList(@PathVariable String date) {
        return ResponseEntity.ok(showAllService.getDayBookDtoList(LocalDate.parse(date)));
    }

    @GetMapping("/day-book/{type}/{id}")
    public ResponseEntity<Object> getDayBookDetailsById(@PathVariable String type, @PathVariable Long id) {
        return ResponseEntity.ok(showAllService.getDayBookDetailsById(id, type));
    }

    @GetMapping("/all-transactions")
    public ResponseEntity<AllTransactionsDto> getAllTransaction(@RequestParam String startDate, @RequestParam String endDate) {
        return ResponseEntity.ok(showAllService.getAllTransactions(startDate, endDate));
    }
}
