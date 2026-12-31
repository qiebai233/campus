ARG MAVEN_IMAGE=maven:3.9-eclipse-temurin-17
ARG JRE_IMAGE=eclipse-temurin:17-jre
FROM ${MAVEN_IMAGE} AS build
WORKDIR /src
COPY . .
RUN --mount=type=cache,target=/root/.m2 mvn -B -ntp package
FROM ${JRE_IMAGE}
COPY --from=build /src/target/app.jar /app.jar
ENTRYPOINT ["java","-Xmx320m","-jar","/app.jar"]

