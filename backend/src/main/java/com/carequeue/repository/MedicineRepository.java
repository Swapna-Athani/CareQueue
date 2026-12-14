package com.carequeue.repository;

import com.carequeue.entity.Medicine;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface MedicineRepository extends JpaRepository<Medicine, Long> {
    @Query("""
            select m from Medicine m
            where m.stockQuantity <= m.reorderLevel
               or m.expiryDate < :today
               or (m.expiryDate >= :today and m.expiryDate <= :expiryThreshold)
            order by m.expiryDate asc
            """)
    List<Medicine> findAlerts(
            @Param("today") LocalDate today,
            @Param("expiryThreshold") LocalDate expiryThreshold);
}
