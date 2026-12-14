package com.carequeue.dto;

import java.time.LocalDate;

public record MedicineResponse(
        Long id,
        String name,
        String batchNumber,
        Integer stockQuantity,
        Integer reorderLevel,
        LocalDate expiryDate
) {}
