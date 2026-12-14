package com.carequeue.service;

import com.carequeue.dto.DoctorRequest;
import com.carequeue.dto.DoctorResponse;
import com.carequeue.entity.Doctor;
import com.carequeue.exception.ResourceNotFoundException;
import com.carequeue.repository.DoctorRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class DoctorService {
    private final DoctorRepository doctorRepository;

    public DoctorService(DoctorRepository doctorRepository) {
        this.doctorRepository = doctorRepository;
    }

    public List<DoctorResponse> getAll() {
        return doctorRepository.findAll().stream().map(this::toResponse).toList();
    }

    public DoctorResponse create(DoctorRequest request) {
        Doctor doctor = new Doctor(
                request.getName(),
                request.getSpecialization(),
                request.getConsultationFee()
        );
        return toResponse(doctorRepository.save(doctor));
    }

    public Doctor findById(Long id) {
        return doctorRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found with id " + id));
    }

    public Doctor findByIdWithWriteLock(Long id) {
        return doctorRepository.findWithWriteLockById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found with id " + id));
    }

    private DoctorResponse toResponse(Doctor doctor) {
        return new DoctorResponse(
                doctor.getId(),
                doctor.getName(),
                doctor.getSpecialization(),
                doctor.getConsultationFee()
        );
    }
}
