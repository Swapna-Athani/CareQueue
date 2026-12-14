package com.carequeue.repository;

import com.carequeue.entity.Appointment;
import com.carequeue.entity.AppointmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface AppointmentRepository extends JpaRepository<Appointment, Long> {
    boolean existsByDoctorIdAndAppointmentDateAndTimeSlotAndStatus(
            Long doctorId, LocalDate appointmentDate, String timeSlot, AppointmentStatus status);

    @Query("""
            select a from Appointment a
            where (:date is null or a.appointmentDate = :date)
              and (:doctorId is null or a.doctor.id = :doctorId)
            order by a.appointmentDate asc, a.timeSlot asc
            """)
    List<Appointment> findFiltered(@Param("date") LocalDate date, @Param("doctorId") Long doctorId);
}
