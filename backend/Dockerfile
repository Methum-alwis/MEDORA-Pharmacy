# syntax=docker/dockerfile:1

# ──────────────────────────────────────────────────────────────────────────────
# Stage 1: Build Stage (JDK 17 + Node.js/npm + Maven Wrapper)
# ──────────────────────────────────────────────────────────────────────────────
FROM eclipse-temurin:17-jdk-jammy AS builder

WORKDIR /build

# Install Node.js (v20 LTS) and npm for the React/Vite frontend build
RUN apt-get update && \
    apt-get install -y --no-install-recommends curl ca-certificates && \
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash - && \
    apt-get install -y --no-install-recommends nodejs && \
    apt-get clean && \
    rm -rf /var/lib/apt/lists/*

# Copy frontend dependency manifests and install dependencies
# (Build from repository root: docker build -f backend/Dockerfile -t medora-pharmacy .)
COPY frontend/package*.json ./frontend/
RUN npm ci --prefix frontend --no-audit --prefer-offline || npm install --prefix frontend

# Copy Maven wrapper and POM configuration
COPY backend/.mvn ./backend/.mvn
COPY backend/mvnw backend/pom.xml ./backend/

# Normalize line endings and set execution permission for Maven wrapper
RUN sed -i 's/\r$//' backend/mvnw && chmod +x backend/mvnw

# Copy frontend source code and backend application source code
COPY frontend ./frontend
COPY backend/src ./backend/src

# Build complete application through Maven lifecycle:
# (Maven exec-maven-plugin automatically invokes 'npm run build' inside ../frontend)
WORKDIR /build/backend
RUN ./mvnw clean package -DskipTests

# ──────────────────────────────────────────────────────────────────────────────
# Stage 2: Runtime Stage (Lightweight JRE 17)
# ──────────────────────────────────────────────────────────────────────────────
FROM eclipse-temurin:17-jre-jammy AS runner

WORKDIR /app

# Ensure storage directory exists for uploaded prescriptions
# Configurable via FILE_STORAGE_PATH at runtime
RUN mkdir -p /app/uploads/prescriptions

# Set safe production defaults for environment variables
# Note: PORT is provided dynamically by Railway/cloud hosts (server.port=${PORT:8080})
ENV SPRING_PROFILES_ACTIVE=prod \
    FILE_STORAGE_PATH=/app/uploads/prescriptions

# Copy the built Spring Boot executable JAR from the builder stage
COPY --from=builder /build/backend/target/*.jar /app/app.jar

# Run as a dedicated non-root user for container security
RUN useradd -u 1001 -r -s /bin/false appuser && \
    chown -R appuser:appuser /app

USER appuser

# Launch Spring Boot executable JAR with optimized JVM flags
ENTRYPOINT ["java", "-Djava.security.egd=file:/dev/./urandom", "-jar", "/app/app.jar"]
