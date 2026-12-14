package com.carequeue.dto;

import com.carequeue.entity.AppointmentStatus;
import java.time.LocalDate;

public record AppointmentResponse(
        Long id,
        Long doctorId,
        String doctorName,
        String patientName,
        String patientPhone,
        LocalDate appointmentDate,
        String timeSlot,
        AppointmentStatus status,
        String notes
) {}
