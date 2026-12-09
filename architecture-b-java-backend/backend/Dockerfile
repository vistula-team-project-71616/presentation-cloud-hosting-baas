# Container image of the Java backend, for any host that runs containers.
#
#   docker build -t task-manager-backend .
#   docker run -p 8080:8080 -e APP_CORS_ALLOWED_ORIGINS=http://localhost:5502 task-manager-backend
#
# No secret is copied into the image. The database address and password are given
# to the container as environment variables when it starts (see .env.example).

# Stage 1: build the jar with the Gradle wrapper
FROM eclipse-temurin:21-jdk AS build
WORKDIR /src
COPY . .
RUN sh ./gradlew bootJar --no-daemon

# Stage 2: the image that runs. Only a Java runtime and the jar, no build tools.
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /src/build/libs/task-manager-backend-1.0.0.jar app.jar
# Do not run the application as root
USER 1000
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
