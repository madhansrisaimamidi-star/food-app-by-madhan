# ==============================================================================
# FoodieExpress Spring Boot Cloud Server Dockerfile
# Optimized for free cloud hosting (Render, Railway, Koyeb, Fly.io)
# ==============================================================================

# Stage 1: Build JAR using Maven with Eclipse Temurin JDK 17
FROM maven:3.9.6-eclipse-temurin-17 AS builder
WORKDIR /workspace

# Copy Maven descriptor and resolve dependencies for efficient layer caching
COPY pom.xml .
RUN mvn dependency:go-offline -B

# Copy application source code and compile
COPY src ./src
RUN mvn clean package -DskipTests -B

# Stage 2: Minimal runtime image with Alpine Linux & JRE 17
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app

# Copy executable jar from builder stage
COPY --from=builder /workspace/target/*.jar app.jar

# Dynamic PORT assigned by cloud provider (Render, Railway, Koyeb)
ENV PORT=8080
ENV SPRING_PROFILES_ACTIVE=dev

EXPOSE 8080

# Run Spring Boot application
ENTRYPOINT ["sh", "-c", "java -XX:+UseContainerSupport -XX:MaxRAMPercentage=75.0 -Dserver.port=${PORT} -Dspring.profiles.active=${SPRING_PROFILES_ACTIVE} -jar app.jar"]
