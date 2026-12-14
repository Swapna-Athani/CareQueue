package com.carequeue.config;

import com.carequeue.entity.Doctor;
import com.carequeue.entity.Medicine;
import com.carequeue.entity.Specialization;
import com.carequeue.repository.DoctorRepository;
import com.carequeue.repository.MedicineRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.math.BigDecimal;
import java.time.LocalDate;

@Configuration
public class DataSeeder {
    @Bean
    CommandLineRunner seedCareQueue(DoctorRepository doctorRepository,
                                    MedicineRepository medicineRepository) {
        return args -> {
            if (doctorRepository.count() == 0) {
                doctorRepository.saveAll(java.util.List.of(
                        new Doctor("Dr. Maya Shah", Specialization.CARDIOLOGY, new BigDecimal("900.00")),
                        new Doctor("Dr. Aarav Mehta", Specialization.GENERAL, new BigDecimal("500.00")),
                        new Doctor("Dr. Neha Kapoor", Specialization.DERMATOLOGY, new BigDecimal("700.00"))
                ));
            }

            if (medicineRepository.count() == 0) {
                Medicine paracetamol = new Medicine();
                paracetamol.setName("Paracetamol 500mg");
                paracetamol.setBatchNumber("PCM-2405");
                paracetamol.setStockQuantity(18);
                paracetamol.setReorderLevel(20);
                paracetamol.setExpiryDate(LocalDate.now().plusMonths(8));

                Medicine cetirizine = new Medicine();
                cetirizine.setName("Cetirizine 10mg");
                cetirizine.setBatchNumber("CTZ-2311");
                cetirizine.setStockQuantity(5);
                cetirizine.setReorderLevel(10);
                cetirizine.setExpiryDate(LocalDate.now().plusDays(20));

                medicineRepository.save(paracetamol);
                medicineRepository.save(cetirizine);
            }
        };
    }
}
