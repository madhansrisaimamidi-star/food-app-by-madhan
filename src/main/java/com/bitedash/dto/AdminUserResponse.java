package com.bitedash.dto;

import com.bitedash.entity.Role;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record AdminUserResponse(
        Long id,
        String name,
        String email,
        Role role,
        LocalDateTime createdAt,
        long orderCount,
        BigDecimal totalSpent) {
}
