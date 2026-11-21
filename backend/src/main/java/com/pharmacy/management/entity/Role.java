package com.pharmacy.management.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Role entity — maps to the `roles` table.
 * Four fixed roles: ADMIN, PHARMACIST, CASHIER, CUSTOMER.
 */
@Entity
@Table(name = "roles")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Role {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "name", nullable = false, unique = true, length = 20)
    private RoleName name;

    public enum RoleName {
        ADMIN,
        PHARMACIST,
        CASHIER,
        CUSTOMER
    }
}
