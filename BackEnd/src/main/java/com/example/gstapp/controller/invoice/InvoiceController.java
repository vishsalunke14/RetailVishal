package com.example.gstapp.controller.invoice;

import com.example.gstapp.dto.invoice.InvoiceRequest;
import com.example.gstapp.dto.invoice.InvoiceResponse;
import com.example.gstapp.service.invoice.InvoiceService;
import com.example.gstapp.service.authentication.SecurityService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;


@Slf4j
@RestController
@RequestMapping("/api/v1/invoices")
public class InvoiceController {

    private final InvoiceService invoiceService;
    private final SecurityService securityService;

    @Autowired
    public InvoiceController(InvoiceService invoiceService, SecurityService securityService) {
        this.invoiceService = invoiceService;
        this.securityService = securityService;
    }


    /**
     * This endpoint is used to create a new invoice.
     *
     * @param request The request containing the details of the new invoice.
     * @return The created invoice.
     */
    @PostMapping
    public ResponseEntity<InvoiceResponse> createInvoice(@RequestBody InvoiceRequest request) {
        Long userId = securityService.getCurrentUserId();
        log.info("POST /api/v1/invoices - Creating invoice for user: {}", userId);

        // Set userId from JWT token (override any value in request for security)
        request.setUserId(userId);

        try {
            InvoiceResponse response = invoiceService.createInvoice(request);
            log.info("Invoice created successfully with ID: {} and number: {} for user : {}", response.getId(), response.getInvoiceNumber(), userId);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            log.error("Invalid argument while creating invoice: {}", e.getMessage(), e);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage(), e);
        } catch (org.springframework.dao.DataIntegrityViolationException e) {
            log.error("Data integrity violation while creating invoice: {}", e.getMostSpecificCause().getMessage(), e);
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Data constraint violation: " + e.getMostSpecificCause().getMessage(), e);
        } catch (RuntimeException e) {
            log.error("Unexpected error while creating invoice: {}", e.getMessage(), e);
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, e.getMessage(), e);
        }
    }

    /**
     * This endpoint is used to get an invoice by its ID.
     *
     * @param id The ID of the invoice.
     * @return The invoice with the given ID.
     */
    @GetMapping("/{id}")
    public ResponseEntity<InvoiceResponse> getInvoice(@PathVariable Long id) {
        Long userId = securityService.getCurrentUserId();
        log.info("GET /api/v1/invoices/{} - Fetching invoice for user: {}", id, userId);
        InvoiceResponse response = invoiceService.getInvoiceById(id, userId);
        log.debug("Invoice found: {}", response.getInvoiceNumber());
        return ResponseEntity.ok(response);
    }

    /**
     * This endpoint is used to list all invoices for the current user.
     *
     * @param customerId The ID of the customer for which to list the invoices.
     * @param pageable   The pagination information.
     * @return A page of invoices.
     */
    @GetMapping
    public ResponseEntity<Page<InvoiceResponse>> listInvoices(
            @RequestParam(required = false) Long customerId,
            Pageable pageable
    ) {
        Long userId = securityService.getCurrentUserId();
        log.info("GET /api/v1/invoices - Listing invoices for user: {}, customer: {}, page: {}", userId, customerId, pageable.getPageNumber());
        Page<InvoiceResponse> response = invoiceService.listInvoices(userId, pageable, customerId);
        log.debug("Found {} invoices (total: {})", response.getNumberOfElements(), response.getTotalElements());
        return ResponseEntity.ok(response);
    }

    /**
     * This endpoint is used to update an existing invoice.
     *
     * @param id      The ID of the invoice to be updated.
     * @param request The request containing the new details of the invoice.
     * @return The updated invoice.
     */
    @PutMapping("/{id}")
    public ResponseEntity<InvoiceResponse> updateInvoice(
            @PathVariable Long id,
            @RequestBody InvoiceRequest request) {
        Long userId = securityService.getCurrentUserId();
        log.info("PUT /api/v1/invoices/{} - Updating invoice for user: {}", id, userId);

        // Set userId from JWT token and verify authorization
        request.setUserId(userId);
        securityService.verifyUserAccess(userId); // Verify user can only update their own invoices

        InvoiceResponse response = invoiceService.updateInvoice(id, request);
        log.info("Invoice updated successfully with ID: {}", response.getId());
        return ResponseEntity.ok(response);
    }

    /**
     * This endpoint is used to delete an invoice.
     *
     * @param id The ID of the invoice to be deleted.
     * @return A response indicating the result of the deletion.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteInvoice(@PathVariable Long id) {
        Long userId = securityService.getCurrentUserId();
        log.info("DELETE /api/v1/invoices/{} - Deleting invoice for user: {}", id, userId);

        // Verify authorization - user can only delete their own invoices
        securityService.verifyUserAccess(userId);

        invoiceService.deleteInvoice(id, userId);
        log.info("Invoice deleted successfully with ID: {}", id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/send")
    public ResponseEntity<String> sendInvoice(
            @PathVariable Long id,
            @RequestParam(defaultValue = "EMAIL") String channel
    ) {
        Long userId = securityService.getCurrentUserId();
        invoiceService.sendInvoice(id, userId, channel);
        return ResponseEntity.ok("Invoice sent via " + channel);
    }

 }
