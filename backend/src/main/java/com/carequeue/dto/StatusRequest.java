package com.carequeue.dto;

import com.carequeue.entity.AppointmentStatus;
import jakarta.validation.constraints.NotNull;

public class StatusRequest {
    @NotNull(message = "Status is required")
    private AppointmentStatus status;

    public AppointmentStatus getStatus() { return status; }
    public void setStatus(AppointmentStatus status) { this.status = status; }
}
