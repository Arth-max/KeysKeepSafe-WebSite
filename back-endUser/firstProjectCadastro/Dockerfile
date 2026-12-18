FROM maven:3.9-eclipse-temurin-26 AS build

WORKDIR /app
COPY pom.xml .

RUN mvn dependency:go-offline -B
COPY src ./src

RUN mvn clean package -DskipTests -B

FROM eclipse-temurin:26-jre

WORKDIR /app
RUN groupadd -r -g 1001 spring \
 && useradd -r -u 1001 -g spring spring \
 && mkdir -p /data/uploads /data/logs \
 && chown -R spring:spring /data

COPY --from=build --chown=spring:spring /app/target/*.jar app.jar

RUN mkdir -p /data/uploads && chown -R spring /data
ENV UPLOAD_DIR=/data/uploads
ENV LOG_DIR=/data/logs
ENV TZ=America/Belem

USER spring
EXPOSE 8081

ENTRYPOINT ["java", "-jar", "app.jar"]