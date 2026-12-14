package com.carequeue.dto;

import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public class AppointmentRequest {
    @NotNull(message = "Doctor id is required")
    @Positive(message = "Doctor id must be positive")
    private Long doctorId;
    @NotBlank(message = "Patient name is required")
    @Size(max = 255, message = "Patient name must be at most 255 characters")
    private String patientName;
    @NotBlank(message = "Patient phone is required")
    @Size(max = 50, message = "Patient phone must be at most 50 characters")
    private String patientPhone;
    @NotNull(message = "Appointment date is required")
    @FutureOrPresent(message = "Appointment date cannot be in the past")
    private LocalDate appointmentDate;
    @NotBlank(message = "Time slot is required")
    @Size(max = 50, message = "Time slot must be at most 50 characters")
    private String timeSlot;
    @Size(max = 1000, message = "Notes must be at most 1000 characters")
    private String notes;

    public Long getDoctorId() { return doctorId; }
    public void setDoctorId(Long doctorId) { this.doctorId = doctorId; }
    public String getPatientName() { return patientName; }
    public void setPatientName(String patientName) { this.patientName = patientName; }
    public String getPatientPhone() { return patientPhone; }
    public void setPatientPhone(String patientPhone) { this.patientPhone = patientPhone; }
    public LocalDate getAppointmentDate() { return appointmentDate; }
    public void setAppointmentDate(LocalDate appointmentDate) { this.appointmentDate = appointmentDate; }
    public String getTimeSlot() { return timeSlot; }
    public void setTimeSlot(String timeSlot) { this.timeSlot = timeSlot; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
