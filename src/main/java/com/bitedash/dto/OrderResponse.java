package com.bitedash.dto;

import com.bitedash.entity.Order;
import com.bitedash.entity.OrderStatus;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record OrderResponse(
    Long id,
    Long userId,
    String userName,
    String userEmail,
    String deliveryAddress,
    BigDecimal totalAmount,
    OrderStatus status,
    LocalDateTime orderedAt,
    List<Item> items
) {
    public record Item(Long foodItemId, String name, int quantity, BigDecimal unitPrice) {}

    public static OrderResponse of(Order o) {
        return new OrderResponse(
            o.getId(),
            o.getUser() != null ? o.getUser().getId() : null,
            o.getUser() != null ? o.getUser().getName() : null,
            o.getUser() != null ? o.getUser().getEmail() : null,
            o.getDeliveryAddress(),
            o.getTotalAmount(),
            o.getStatus(),
            o.getOrderedAt(),
            o.getItems().stream().map(i -> new Item(
                i.getFoodItem().getId(),
                i.getFoodItem().getName(),
                i.getQuantity(),
                i.getUnitPrice()
            )).toList()
        );
    }
}
