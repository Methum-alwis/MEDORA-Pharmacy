package com.pharmacy.management.controller;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import com.pharmacy.management.service.CategoryService;
import lombok.RequiredArgsConstructor;

@Controller
@RequiredArgsConstructor
public class ShopPageController {
    private final CategoryService categoryService;
    @GetMapping({"/customer/medicines", "/customer/shop", "/shop"})
    public String shop(@RequestParam(required = false) Long categoryId, Model model) {
        if (categoryId != null) {
            model.addAttribute("activeCategoryId", categoryId);
        }
        model.addAttribute("categories", categoryService.getActiveCategories());
        return "shop/shop";
    }

    @GetMapping({"/customer/medicines/{id}", "/customer/medicine/{id}", "/shop/medicine/{id}"})
    public String medicineDetails(@PathVariable Long id) {
        return "shop/product-details";
    }

    @GetMapping({"/shop/category/{categoryId}", "/customer/shop/category/{categoryId}"})
    public String categoryPage(@PathVariable Long categoryId, Model model) {
        model.addAttribute("activeCategory", categoryService.getCategoryById(categoryId));
        model.addAttribute("categories", categoryService.getActiveCategories());
        return "shop/category";
    }
}