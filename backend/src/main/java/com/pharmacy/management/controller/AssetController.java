package com.pharmacy.management.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.servlet.view.RedirectView;

@Controller
public class AssetController {
    @GetMapping("/favicon.ico")
    public RedirectView favicon() {
        return new RedirectView("/images/favicon.png");
    }
}