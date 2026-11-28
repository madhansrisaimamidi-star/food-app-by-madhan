package com.bitedash.controller;

import com.bitedash.dto.AdminStatsResponse;
import com.bitedash.dto.AdminUserResponse;
import com.bitedash.dto.OrderResponse;
import com.bitedash.dto.UpdateOrderStatusRequest;
import com.bitedash.entity.Role;
import com.bitedash.entity.User;
import com.bitedash.exception.BadRequestException;
import com.bitedash.exception.ForbiddenException;
import com.bitedash.exception.NotFoundException;
import com.bitedash.repository.UserRepository;
import com.bitedash.service.AdminService;
import com.bitedash.service.JwtService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;
    private final UserRepository userRepository;
    private final JwtService jwtService;

    public AdminController(AdminService adminService, UserRepository userRepository, JwtService jwtService) {
        this.adminService = adminService;
        this.userRepository = userRepository;
        this.jwtService = jwtService;
    }

    private User requireAdmin(String authHeader, Long xUserId) {
        Long resolvedId = null;
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String token = authHeader.substring(7).trim();
            resolvedId = jwtService.validateAndGetUserId(token);
        } else if (xUserId != null) {
            resolvedId = xUserId;
        }

        if (resolvedId == null) {
            throw new BadRequestException("Authorization token (Bearer token) or X-User-Id is required for admin access.");
        }

        final Long userId = resolvedId;
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("User account not found: " + userId));

        if (user.getRole() != Role.ADMIN) {
            throw new ForbiddenException("Access denied: Administrator privileges required. Regular users cannot access the admin database or user records.");
        }

        return user;
    }

    @GetMapping("/users")
    public List<AdminUserResponse> getAllUsers(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-User-Id", required = false) Long xUserId) {
        requireAdmin(authHeader, xUserId);
        return adminService.listAllUsers();
    }

    @GetMapping("/orders")
    public List<OrderResponse> getAllOrders(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-User-Id", required = false) Long xUserId) {
        requireAdmin(authHeader, xUserId);
        return adminService.listAllOrders();
    }

    @PatchMapping("/orders/{id}/status")
    public OrderResponse updateOrderStatus(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-User-Id", required = false) Long xUserId,
            @PathVariable Long id,
            @Valid @RequestBody UpdateOrderStatusRequest request) {
        requireAdmin(authHeader, xUserId);
        return adminService.updateOrderStatus(id, request.status());
    }

    @GetMapping("/stats")
    public AdminStatsResponse getStats(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-User-Id", required = false) Long xUserId) {
        requireAdmin(authHeader, xUserId);
        return adminService.getStats();
    }
}
