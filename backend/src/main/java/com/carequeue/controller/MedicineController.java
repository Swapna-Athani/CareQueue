package com.carequeue.controller;

import com.carequeue.dto.MedicineRequest;
import com.carequeue.dto.MedicineResponse;
import com.carequeue.dto.StockRequest;
import com.carequeue.service.MedicineService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/medicines")
public class MedicineController {
    private final MedicineService medicineService;

    public MedicineController(MedicineService medicineService) {
        this.medicineService = medicineService;
    }

    @GetMapping
    public List<MedicineResponse> getAll() {
        return medicineService.getAll();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MedicineResponse create(@Valid @RequestBody MedicineRequest request) {
        return medicineService.create(request);
    }

    @PatchMapping("/{id}/stock")
    public MedicineResponse updateStock(@PathVariable Long id,
                                        @Valid @RequestBody StockRequest request) {
        return medicineService.updateStock(id, request);
    }

    @GetMapping("/alerts")
    public List<MedicineResponse> getAlerts() {
        return medicineService.getAlerts();
    }
}
