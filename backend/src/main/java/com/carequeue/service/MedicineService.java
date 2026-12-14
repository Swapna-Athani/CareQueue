package com.carequeue.service;

import com.carequeue.dto.MedicineRequest;
import com.carequeue.dto.MedicineResponse;
import com.carequeue.dto.StockRequest;
import com.carequeue.entity.Medicine;
import com.carequeue.exception.ResourceNotFoundException;
import com.carequeue.repository.MedicineRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class MedicineService {
    private final MedicineRepository medicineRepository;

    public MedicineService(MedicineRepository medicineRepository) {
        this.medicineRepository = medicineRepository;
    }

    public List<MedicineResponse> getAll() {
        return medicineRepository.findAll().stream().map(this::toResponse).toList();
    }

    public MedicineResponse create(MedicineRequest request) {
        Medicine medicine = new Medicine();
        medicine.setName(request.getName());
        medicine.setBatchNumber(request.getBatchNumber());
        medicine.setStockQuantity(request.getStockQuantity());
        medicine.setReorderLevel(request.getReorderLevel());
        medicine.setExpiryDate(request.getExpiryDate());
        return toResponse(medicineRepository.save(medicine));
    }

    @Transactional
    public MedicineResponse updateStock(Long id, StockRequest request) {
        Medicine medicine = medicineRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Medicine not found with id " + id));
        medicine.setStockQuantity(request.getStockQuantity());
        return toResponse(medicineRepository.save(medicine));
    }

    public List<MedicineResponse> getAlerts() {
        LocalDate today = LocalDate.now();
        LocalDate threshold = today.plusDays(30);
        return medicineRepository.findAlerts(today, threshold).stream().map(this::toResponse).toList();
    }

    private MedicineResponse toResponse(Medicine medicine) {
        return new MedicineResponse(
                medicine.getId(),
                medicine.getName(),
                medicine.getBatchNumber(),
                medicine.getStockQuantity(),
                medicine.getReorderLevel(),
                medicine.getExpiryDate()
        );
    }
}
