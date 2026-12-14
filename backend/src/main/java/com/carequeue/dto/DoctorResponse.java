package com.carequeue.dto;

import com.carequeue.entity.Specialization;
import java.math.BigDecimal;

public record DoctorResponse(Long id, String name, Specialization specialization, BigDecimal consultationFee) {}
