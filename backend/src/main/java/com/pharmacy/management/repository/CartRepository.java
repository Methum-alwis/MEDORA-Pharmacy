package com.pharmacy.management.repository;

import com.pharmacy.management.entity.Cart;
import com.pharmacy.management.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface CartRepository extends JpaRepository<Cart, Long> {
    Optional<Cart> findByCustomer(User customer);
}