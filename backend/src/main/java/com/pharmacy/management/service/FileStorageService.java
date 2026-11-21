package com.pharmacy.management.service;

import com.pharmacy.management.exception.ValidationException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

@Service
public class FileStorageService {

    private final Path fileStorageLocation;
    private static final List<String> ALLOWED_EXTENSIONS = Arrays.asList("jpg", "jpeg", "png", "pdf");

    public FileStorageService() {
        this("uploads/prescriptions");
    }

    @Autowired
    public FileStorageService(@Value("${file.upload-dir:${FILE_STORAGE_PATH:uploads/prescriptions}}") String uploadDir) {
        String configuredPath = (uploadDir != null && !uploadDir.isBlank()) ? uploadDir.trim() : "uploads/prescriptions";
        if ("uploads/prescriptions".equals(configuredPath)
                && !Files.exists(Paths.get(configuredPath))
                && Files.exists(Paths.get("backend", "uploads", "prescriptions"))) {
            configuredPath = Paths.get("backend", "uploads", "prescriptions").toString();
        }
        this.fileStorageLocation = Paths.get(configuredPath).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.fileStorageLocation);
        } catch (Exception ex) {
            throw new RuntimeException("Could not create the directory where the uploaded files will be stored.", ex);
        }
    }

    public String storeFile(MultipartFile file) {
        String originalFilename = StringUtils.cleanPath(file.getOriginalFilename());

        if (file.isEmpty()) {
            throw new ValidationException("Cannot store empty file " + originalFilename);
        }

        if (originalFilename.contains("..")) {
            throw new ValidationException("Sorry! Filename contains invalid path sequence " + originalFilename);
        }

        String extension = "";
        int i = originalFilename.lastIndexOf('.');
        if (i > 0) {
            extension = originalFilename.substring(i + 1).toLowerCase();
        }

        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new ValidationException("Sorry! File format not supported. Only JPG, JPEG, PNG, and PDF are allowed.");
        }

        String targetFileName = UUID.randomUUID().toString() + "." + extension;

        try {
            Path targetLocation = this.fileStorageLocation.resolve(targetFileName);
            Files.copy(file.getInputStream(), targetLocation, StandardCopyOption.REPLACE_EXISTING);
            return targetFileName;
        } catch (IOException ex) {
            throw new ValidationException("Could not store file " + originalFilename + ". Please try again!");
        }
    }

    public Path loadFileAsResource(String fileName) {
        try {
            Path filePath = this.fileStorageLocation.resolve(fileName).normalize();
            if (Files.exists(filePath)) {
                return filePath;
            } else {
                throw new ValidationException("File not found " + fileName);
            }
        } catch (Exception ex) {
            throw new ValidationException("File not found " + fileName);
        }
    }
}
