package com.carequeue.service;

import com.carequeue.dto.AppointmentRequest;
import com.carequeue.dto.AppointmentResponse;
import com.carequeue.dto.StatusRequest;
import com.carequeue.entity.Appointment;
import com.carequeue.entity.AppointmentStatus;
import com.carequeue.entity.Doctor;
import com.carequeue.exception.ConflictException;
import com.carequeue.exception.ResourceNotFoundException;
import com.carequeue.repository.AppointmentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class AppointmentService {
    private final AppointmentRepository appointmentRepository;
    private final DoctorService doctorService;

    public AppointmentService(AppointmentRepository appointmentRepository, DoctorService doctorService) {
        this.appointmentRepository = appointmentRepository;
        this.doctorService = doctorService;
    }

    public List<AppointmentResponse> getAll(LocalDate date, Long doctorId) {
        return appointmentRepository.findFiltered(date, doctorId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public AppointmentResponse create(AppointmentRequest request) {
        Doctor doctor = doctorService.findByIdWithWriteLock(request.getDoctorId());

        boolean alreadyBooked = appointmentRepository.existsByDoctorIdAndAppointmentDateAndTimeSlotAndStatus(
                doctor.getId(),
                request.getAppointmentDate(),
                request.getTimeSlot(),
                AppointmentStatus.BOOKED
        );
        if (alreadyBooked) {
            throw new ConflictException("This doctor is already booked for the selected date and time slot");
        }

        Appointment appointment = new Appointment();
        appointment.setDoctor(doctor);
        appointment.setPatientName(request.getPatientName());
        appointment.setPatientPhone(request.getPatientPhone());
        appointment.setAppointmentDate(request.getAppointmentDate());
        appointment.setTimeSlot(request.getTimeSlot());
        appointment.setNotes(request.getNotes());
        appointment.setStatus(AppointmentStatus.BOOKED);

        return toResponse(appointmentRepository.save(appointment));
    }

    @Transactional
    public AppointmentResponse updateStatus(Long id, StatusRequest request) {
        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found with id " + id));

        if (appointment.getStatus() != AppointmentStatus.BOOKED) {
            throw new ConflictException("Only a BOOKED appointment can be changed to COMPLETED or CANCELLED");
        }
        if (request.getStatus() == AppointmentStatus.COMPLETED
                || request.getStatus() == AppointmentStatus.CANCELLED) {
            appointment.setStatus(request.getStatus());
        } else {
            throw new IllegalArgumentException("Status must be COMPLETED or CANCELLED");
        }
        return toResponse(appointmentRepository.save(appointment));
    }

    private AppointmentResponse toResponse(Appointment appointment) {
        return new AppointmentResponse(
                appointment.getId(),
                appointment.getDoctor().getId(),
                appointment.getDoctor().getName(),
                appointment.getPatientName(),
                appointment.getPatientPhone(),
                appointment.getAppointmentDate(),
                appointment.getTimeSlot(),
                appointment.getStatus(),
                appointment.getNotes()
        );
    }
}
