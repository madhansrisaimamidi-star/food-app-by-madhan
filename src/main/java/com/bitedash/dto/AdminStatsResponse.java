package com.bitedash.dto;

import java.math.BigDecimal;

public record AdminStatsResponse(
    long totalUsers,
    long totalOrders,
    BigDecimal totalRevenue,
    long activeOrders
) {}
