package com.bitedash.service;

import com.bitedash.dto.AdminStatsResponse;
import com.bitedash.dto.AdminUserResponse;
import com.bitedash.dto.OrderResponse;
import com.bitedash.entity.Order;
import com.bitedash.entity.OrderStatus;
import com.bitedash.entity.User;
import com.bitedash.exception.NotFoundException;
import com.bitedash.repository.OrderRepository;
import com.bitedash.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final OrderRepository orderRepository;

    public AdminService(UserRepository userRepository, OrderRepository orderRepository) {
        this.userRepository = userRepository;
        this.orderRepository = orderRepository;
    }

    @Transactional(readOnly = true)
    public List<AdminUserResponse> listAllUsers() {
        List<User> allUsers = userRepository.findAll();
        return allUsers.stream().map(u -> {
            List<Order> uOrders = orderRepository.findByUserIdOrderByOrderedAtDesc(u.getId());
            long count = uOrders.size();
            BigDecimal totalSpent = uOrders.stream()
                    .filter(o -> o.getStatus() != OrderStatus.CANCELLED)
                    .map(Order::getTotalAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            return new AdminUserResponse(
                    u.getId(),
                    u.getName(),
                    u.getEmail(),
                    u.getRole(),
                    u.getCreatedAt(),
                    count,
                    totalSpent
            );
        }).toList();
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> listAllOrders() {
        return orderRepository.findAllByOrderByOrderedAtDesc().stream()
                .map(OrderResponse::of)
                .toList();
    }

    @Transactional
    public OrderResponse updateOrderStatus(Long orderId, OrderStatus newStatus) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new NotFoundException("Order not found with id: " + orderId));
        order.setStatus(newStatus);
        Order saved = orderRepository.save(order);
        return OrderResponse.of(saved);
    }

    @Transactional(readOnly = true)
    public AdminStatsResponse getStats() {
        long totalUsers = userRepository.count();
        List<Order> allOrders = orderRepository.findAll();
        long totalOrders = allOrders.size();
        BigDecimal totalRevenue = allOrders.stream()
                .filter(o -> o.getStatus() != OrderStatus.CANCELLED)
                .map(Order::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        long activeOrders = allOrders.stream()
                .filter(o -> o.getStatus() == OrderStatus.PLACED ||
                             o.getStatus() == OrderStatus.CONFIRMED ||
                             o.getStatus() == OrderStatus.PREPARING ||
                             o.getStatus() == OrderStatus.OUT_FOR_DELIVERY)
                .count();

        return new AdminStatsResponse(totalUsers, totalOrders, totalRevenue, activeOrders);
    }
}
