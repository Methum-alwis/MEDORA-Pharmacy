from pathlib import Path
import re
import shutil

root = Path(r'c:\Users\methum\Desktop\pharmacy-management-system1-epic-organized\src\main\java\com\pharmacy\management')

# Class names mapped to their MVC layer.
class_to_pkg = {
    # entity models
    'ActivityLog': 'entity',
    'Role': 'entity',
    'User': 'entity',
    'Invoice': 'entity',
    'Payment': 'entity',
    'Medicine': 'entity',
    'Order': 'entity',
    'OrderItem': 'entity',
    'Prescription': 'entity',

    # DTOs / request payloads
    'ProfileUpdateRequest': 'dto',
    'RegisterRequest': 'dto',
    'UserAdminDto': 'dto',
    'DashboardStats': 'dto',
    'PaymentRequest': 'dto',
    'SalesReport': 'dto',
    'MedicineRequest': 'dto',
    'OrderItemRequest': 'dto',
    'OrderRequest': 'dto',
    'OrderStatusRequest': 'dto',

    # repositories
    'ActivityLogRepository': 'repository',
    'RoleRepository': 'repository',
    'UserRepository': 'repository',
    'InvoiceRepository': 'repository',
    'PaymentRepository': 'repository',
    'MedicineRepository': 'repository',
    'OrderItemRepository': 'repository',
    'OrderRepository': 'repository',
    'PrescriptionRepository': 'repository',

    # services
    'ActivityLogService': 'service',
    'AuthService': 'service',
    'CustomUserDetailsService': 'service',
    'UserService': 'service',
    'BillingService': 'service',
    'ReportService': 'service',
    'InventoryService': 'service',
    'OrderService': 'service',
    'PrescriptionService': 'service',

    # controllers
    'AuthController': 'controller',
    'CustomerController': 'controller',
    'UserController': 'controller',
    'BillingController': 'controller',
    'BillingPageController': 'controller',
    'DashboardStatsController': 'controller',
    'ReportController': 'controller',
    'InventoryController': 'controller',
    'MedicinePageController': 'controller',
    'OrderController': 'controller',
    'PrescriptionController': 'controller',
    'PrescriptionPageController': 'controller',
    'HealthController': 'controller',

    # security
    'CustomAuthenticationSuccessHandler': 'security',
}

# Files already in correct packages remain as-is.
legacy_sources = list(root.rglob('*.java'))
for p in legacy_sources:
    rel = p.relative_to(root)
    if rel.parts and rel.parts[0] in {'controller', 'service', 'entity', 'dto', 'repository', 'security', 'config', 'exception', 'util'}:
        continue

    name = p.stem
    target_pkg = class_to_pkg.get(name)
    if not target_pkg:
        if name.endswith('Controller'):
            target_pkg = 'controller'
        elif name.endswith('Service'):
            target_pkg = 'service'
        elif name.endswith('Repository'):
            target_pkg = 'repository'
        elif name.endswith('Request') or name.endswith('Dto') or name.endswith('Stats') or name.endswith('Report'):
            target_pkg = 'dto'
        elif name.endswith('PageController'):
            target_pkg = 'controller'
        elif name in {'Medicine', 'Order', 'Prescription', 'Role', 'User', 'ActivityLog', 'Invoice', 'Payment'}:
            target_pkg = 'entity'
        else:
            continue

    target_dir = root / target_pkg
    target_dir.mkdir(parents=True, exist_ok=True)
    target_file = target_dir / p.name

    if p != target_file:
        shutil.move(str(p), str(target_file))

    # Update package declaration for the moved source file.
    text = target_file.read_text(encoding='utf-8')
    text = re.sub(r'package\s+com\.pharmacy\.management\.[A-Za-z0-9_.]+;', f'package com.pharmacy.management.{target_pkg};', text, count=1)

    # Update old package references to new package names.
    for old_name, new_pkg in class_to_pkg.items():
        text = text.replace(f'com.pharmacy.management.{old_name}', f'com.pharmacy.management.{new_pkg}.{old_name}')

    # Rewrite old domain-package references in imports and type usage.
    text = re.sub(
        r'com\.pharmacy\.management\.(authentication|billing|medicine|prescription)\.([A-Za-z0-9_]+)',
        lambda m: f'com.pharmacy.management.{class_to_pkg.get(m.group(2), "entity")}.{m.group(2)}',
        text,
    )

    target_file.write_text(text, encoding='utf-8')

# Clean empty legacy directories left behind by moves.
for legacy in [root / 'authentication', root / 'billing', root / 'medicine', root / 'prescription']:
    if legacy.exists() and not any(legacy.iterdir()):
        legacy.rmdir()

print('MVC package refactor completed.')
