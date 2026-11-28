package com.bitedash.service;

import com.bitedash.dto.OrderResponse;
import com.bitedash.entity.Order;
import com.bitedash.entity.OrderStatus;
import com.bitedash.exception.NotFoundException;
import com.bitedash.repository.OrderRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Automated On-Time Delivery Scheduler & Lifecycle Engine
 *
 * Automatically monitors active orders in the database and progresses them
 * through the delivery lifecycle on time:
 * PLACED -> CONFIRMED -> PREPARING -> OUT_FOR_DELIVERY -> DELIVERED
 *
 * Once delivery time is reached (or on trigger), automatically updates
 * the order status in the database to DELIVERED so administrators and customers
 * see the real-time fulfillment.
 */
@Service
public class OrderDeliveryScheduler {

    private static final Logger log = LoggerFactory.getLogger(OrderDeliveryScheduler.class);

    private final OrderRepository orderRepository;

    public OrderDeliveryScheduler(OrderRepository orderRepository) {
        this.orderRepository = orderRepository;
    }

    /**
     * Periodic delivery lifecycle engine.
     * Evaluates orders every 3 seconds to guarantee on-time delivery updates in the database.
     */
    @Scheduled(fixedDelay = 3000)
    @Transactional
    public void processActiveDeliveries() {
        List<OrderStatus> activeStatuses = List.of(
                OrderStatus.PLACED,
                OrderStatus.CONFIRMED,
                OrderStatus.PREPARING,
                OrderStatus.OUT_FOR_DELIVERY
        );

        List<Order> activeOrders = orderRepository.findByStatusIn(activeStatuses);
        if (activeOrders.isEmpty()) {
            return;
        }

        LocalDateTime now = LocalDateTime.now();

        for (Order order : activeOrders) {
            if (order.getOrderedAt() == null) {
                continue;
            }

            long elapsedSeconds = Duration.between(order.getOrderedAt(), now).getSeconds();
            OrderStatus currentStatus = order.getStatus();
            OrderStatus targetStatus = currentStatus;

            // Delivery time: randomly between 15 and 20 minutes (900 to 1200 seconds, not less than 15 minutes!)
            long totalDeliverySeconds = 900 + (Math.abs(order.getId().hashCode()) % 301);

            if (elapsedSeconds >= totalDeliverySeconds) {
                targetStatus = OrderStatus.DELIVERED;
            } else if (elapsedSeconds >= Math.round(totalDeliverySeconds * 0.70)) {
                targetStatus = OrderStatus.OUT_FOR_DELIVERY;
            } else if (elapsedSeconds >= Math.round(totalDeliverySeconds * 0.35)) {
                targetStatus = OrderStatus.PREPARING;
            } else if (elapsedSeconds >= Math.round(totalDeliverySeconds * 0.10)) {
                targetStatus = OrderStatus.CONFIRMED;
            }

            if (targetStatus != currentStatus) {
                order.setStatus(targetStatus);
                orderRepository.save(order);
                log.info("🛵 [AUTO-DELIVERY] Order #{} transitioned {} -> {} in database (Elapsed: {}s)",
                        order.getId(), currentStatus, targetStatus, elapsedSeconds);
            }
        }
    }

    /**
     * Instantly completes delivery on-demand for immediate testing & simulation.
     */
    @Transactional
    public OrderResponse deliverNow(Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new NotFoundException("Order not found with id: " + orderId));
        order.setStatus(OrderStatus.DELIVERED);
        Order saved = orderRepository.save(order);
        log.info("🎉 [AUTO-DELIVERY] Order #{} instantly marked as DELIVERED in database", orderId);
        return OrderResponse.of(saved);
    }
}
