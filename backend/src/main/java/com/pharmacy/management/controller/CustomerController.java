package com.pharmacy.management.controller;

import com.pharmacy.management.dto.UserAdminDto;
import com.pharmacy.management.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('CASHIER', 'ADMIN')")
public class CustomerController {
    private final UserService userService;

    @GetMapping
    public List<UserAdminDto> list() {
        return userService.getAllUsers();
    }
}