package com.bitedash.repository;

import com.bitedash.entity.Order;
import com.bitedash.entity.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Collection;
import java.util.List;

public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findByUserIdOrderByOrderedAtDesc(Long userId);
    List<Order> findAllByOrderByOrderedAtDesc();
    List<Order> findByStatusIn(Collection<OrderStatus> statuses);
    long countByStatus(OrderStatus status);
}

