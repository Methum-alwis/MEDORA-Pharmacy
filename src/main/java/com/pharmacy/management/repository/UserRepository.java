package com.pharmacy.management.repository;

import com.pharmacy.management.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

import com.pharmacy.management.entity.Role;

/**
 * UserRepository — data access for User entities.
 */
@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByUsername(String username);

    Optional<User> findByUsernameOrEmail(String username, String email);

    Optional<User> findByEmail(String email);

    Optional<User> findByResetToken(String resetToken);

    boolean existsByUsername(String username);

    boolean existsByEmail(String email);

    long countByRole_NameAndActiveTrue(Role.RoleName roleName);

    java.util.List<User> findByRole_NameAndActiveTrue(Role.RoleName roleName);
}
